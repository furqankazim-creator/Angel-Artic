import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import * as Speech from 'expo-speech';
import {
  AudioQuality, IOSOutputFormat, RecordingPresets, createAudioPlayer, getRecordingPermissionsAsync, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder,
} from 'expo-audio';
import { SPEECH_DB, TICK_MS, TOO_QUIET_PEAK_DB, NO_SPEECH_PEAK_DB, applyMicGain } from './lib/gate';
import { useStore } from './store';
import { VOICE } from './data/voiceMap';
import { resumeWebAudio, unlockWebAudio } from './webAudioUnlock';

const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
let current: ReturnType<typeof createAudioPlayer> | null = null;
let activePlayer: ReturnType<typeof createAudioPlayer> | null = null;

export const MOBILE_VOICE_RECORDER_OPTIONS = {
  ...RecordingPresets.HIGH_QUALITY,
  numberOfChannels: 1,
  isMeteringEnabled: true,
  android: {
    ...RecordingPresets.HIGH_QUALITY.android,
    sampleRate: 44100,
    numberOfChannels: 1,
  },
  // iOS records 16 kHz mono WAV so cloud pronunciation scoring can read it.
  ios: {
    ...RecordingPresets.HIGH_QUALITY.ios,
    extension: '.wav',
    outputFormat: IOSOutputFormat.LINEARPCM,
    audioQuality: AudioQuality.MAX,
    sampleRate: 16000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
};

export function stopAllPlayback() {
  Speech.stop();
  try { current?.remove(); } catch {}
  current = null;
  try { activePlayer?.remove(); } catch {}
  activePlayer = null;
}

export async function openMicSettings() {
  if (Platform.OS === 'web') {
    Alert.alert(
      'Microphone permission',
      'Tap the lock or site settings icon in your browser address bar, set Microphone to Allow, then reload the page.',
    );
    return;
  }
  try {
    await Linking.openSettings();
  } catch {
    Alert.alert('Open Settings', 'Please open your phone Settings and allow Microphone access for Angel Artic.');
  }
}

/** Plays a bundled voice clip when one exists (swap any file for a human recording), else the phone's voice. */
export function useSpeak() {
  const { s } = useStore();
  return useCallback((text: string, slow?: boolean) => {
    const wantSlow = !!slow || s.settings.slow;
    const key = slug(text);
    const clip = (wantSlow ? VOICE[`${key}__slow`] : undefined) ?? (wantSlow && !VOICE[`${key}__slow`] ? undefined : VOICE[key]);
    stopAllPlayback();
    setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true, shouldRouteThroughEarpiece: false }).catch(() => {});
    if (clip) {
      try {
        current = createAudioPlayer(clip);
        current.play();
        return;
      } catch {}
    }
    Speech.speak(text, { rate: wantSlow ? 0.5 : 0.9, pitch: 1.05, language: 'en-US' });
  }, [s.settings.slow]);
}

export function playUri(uri: string, opts?: { slow?: boolean; onError?: () => void }) {
  try {
    stopAllPlayback();
    setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true, shouldRouteThroughEarpiece: false }).catch(() => {});
    activePlayer = createAudioPlayer(uri);
    if (opts?.slow) {
      try { activePlayer.setPlaybackRate(0.72); } catch {}
    }
    activePlayer.play();
  } catch {
    opts?.onError?.();
  }
}

function isMobileBrowser() {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
}

// Desktop web-only speech recognition so a heard word can be compared to the target without stealing the mic on mobile browsers.
function startRecognition() {
  if (Platform.OS !== 'web' || isMobileBrowser()) return null;
  const SR = (globalThis as any).SpeechRecognition || (globalThis as any).webkitSpeechRecognition;
  if (!SR) return null;
  try {
    const r = new SR();
    r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 1;
    let text: string | null = null;
    r.onresult = (e: any) => { text = e.results?.[0]?.[0]?.transcript ?? null; };
    r.start();
    return { stop: () => new Promise<string | null>((res) => { r.onend = () => res(text); try { r.stop(); } catch { res(text); } setTimeout(() => res(text), 800); }) };
  } catch { return null; }
}

export type LiveStatus = 'idle' | 'Listening' | 'Hearing you' | 'Too quiet';
export interface Tick { db: number; samples: number[]; speechMs: number; silentMs: number; speechSeen: boolean; elapsed: number }

export interface Capture { samples: number[]; uri?: string; heard: string | null }

/** Records mono audio with live metering and safe mobile audio-session handling. */
export function useMeterRecorder() {
  const { s } = useStore();
  const micBoost = !!s.settings.micBoost;
  const recorder = useAudioRecorder(MOBILE_VOICE_RECORDER_OPTIONS);
  const [recording, setRecording] = useState(false);
  const [status, setStatus] = useState<LiveStatus>('idle');
  const [levels, setLevels] = useState<number[]>([]);
  const [denied, setDenied] = useState(false);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const samples = useRef<number[]>([]);
  const rec = useRef<ReturnType<typeof startRecognition>>(null);
  const done = useRef<((c: Capture) => void) | null>(null);
  const busy = useRef(false);
  // A stop still in flight, and whether the screen is still open. On web, a late stop() or leaving the
  // screen while the mic is preparing leaves no MediaRecorder, and record() then throws.
  const stopping = useRef<Promise<unknown>>(Promise.resolve());
  const alive = useRef(true);

  const finish = useCallback(async () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    const cb = done.current;
    done.current = null;
    setRecording(false);
    setStatus('idle');
    let uri: string | undefined;
    try {
      const p = recorder.stop();
      stopping.current = p.catch(() => {});
      await p;
      uri = recorder.uri ?? undefined;
    } catch {}
    setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true, shouldRouteThroughEarpiece: false }).catch(() => {});
    const heard = rec.current ? await rec.current.stop() : null;
    rec.current = null;
    cb?.({ samples: samples.current, uri, heard });
  }, [recorder]);

  useEffect(() => { alive.current = true; }, []);

  useEffect(() => () => {
    alive.current = false;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (done.current) {
      done.current = null;
      Promise.resolve(recorder.stop()).catch(() => {});
      setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true, shouldRouteThroughEarpiece: false }).catch(() => {});
    }
  }, [recorder]);

  /**
   * opts.autoStop: stop 1500 ms after silence, only once speech was heard.
   * opts.maxMs: hard cap. opts.onTick: live data for the UI.
   */
  const start = useCallback(async (opts: { autoStop?: boolean; maxMs?: number; onTick?: (t: Tick) => void }, onDone: (c: Capture) => void) => {
    if (busy.current) return false;
    busy.current = true;
    setError(null);
    // Must run inside the tap, before any await, or mobile browsers keep the meter silent.
    if (Platform.OS === 'web') unlockWebAudio();
    try {
      stopAllPlayback();
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && !window.isSecureContext) {
          setError('Microphone on a mobile browser requires HTTPS.');
          return false;
        }
      } else {
        let perm = await getRecordingPermissionsAsync();
        if (!perm.granted) {
          perm = await requestRecordingPermissionsAsync();
        }
        setCanAskAgain(perm.canAskAgain ?? true);
        if (!perm.granted) {
          setDenied(true);
          return false;
        }
      }
      setDenied(false);

      if (timer.current) { clearInterval(timer.current); timer.current = null; }
      try {
        await stopping.current;
        // Phones also need a prepared recorder released; on web, stopping an idle one never resolves.
        const prev = recorder.getStatus();
        if (prev.isRecording || (Platform.OS !== 'web' && prev.canRecord)) await recorder.stop();
      } catch {}

      try {
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, shouldRouteThroughEarpiece: false });
        await recorder.prepareToRecordAsync();
        if (!alive.current) return false;
        if (Platform.OS === 'web') await resumeWebAudio();
        recorder.record();
      } catch (e: any) {
        setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true, shouldRouteThroughEarpiece: false }).catch(() => {});
        const msg = String(e?.message ?? e ?? '');
        const name = String(e?.name ?? '');
        if (Platform.OS === 'web' && typeof window !== 'undefined' && !window.isSecureContext) {
          setError('Microphone on a mobile browser requires HTTPS.');
        } else if (/notallowed|permission/i.test(msg) || /NotAllowedError|PermissionDeniedError/i.test(name)) {
          setDenied(true);
        } else {
          setError('Could not start the microphone. Close any other app using the mic and try again.');
        }
        return false;
      }

      samples.current = []; setLevels([]); setRecording(true); setStatus('Listening');
      done.current = onDone;
      rec.current = startRecognition();
      let speechSeen = false, silent = 0, speechMs = 0, elapsed = 0;
      timer.current = setInterval(() => {
        const st = recorder.getStatus();
        const rawDb = typeof st.metering === 'number' ? st.metering : -160;
        const db = applyMicGain(rawDb, micBoost);
        samples.current.push(db);
        elapsed += TICK_MS;
        const heardNow = db > SPEECH_DB;
        if (heardNow) { speechSeen = true; silent = 0; speechMs += TICK_MS; } else if (speechSeen) silent += TICK_MS;
        const peak = Math.max(...samples.current);
        setStatus(heardNow ? 'Hearing you' : elapsed > 2000 && !speechSeen && peak > NO_SPEECH_PEAK_DB && peak < TOO_QUIET_PEAK_DB ? 'Too quiet' : 'Listening');
        setLevels((l) => [...l.slice(-27), db]);
        opts.onTick?.({ db, samples: samples.current, speechMs, silentMs: silent, speechSeen, elapsed });
        if ((opts.autoStop && speechSeen && silent >= 1500) || elapsed >= (opts.maxMs ?? 7000)) finish();
      }, TICK_MS);
      return true;
    } finally {
      busy.current = false;
    }
  }, [recorder, finish, micBoost]);

  return { start, stop: finish, recording, status, levels, denied, canAskAgain, error };
}
