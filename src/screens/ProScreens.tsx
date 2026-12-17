import React, { useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as ImagePicker from 'expo-image-picker';
import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { buildReportHtml } from '../lib/report';
import { persistFile } from '../lib/recordings';
import { MOBILE_VOICE_RECORDER_OPTIONS, openMicSettings, playUri, stopAllPlayback, useSpeak } from '../audio';
import { Pic } from '../art/Pic';
import { WordPic } from '../art/WordPic';
import { Button, Card, Chip, Muted, Pill, Row, Screen, T } from '../ui';
import { POSITIONS, Position, createCustomSound } from '../data/sounds';
import {
  clampPosition,
  createCustomWordEntry,
  guessSoundForWord,
  isDefaultSentence,
  positionLabel,
  wordStats,
} from '../lib/customWords';
import { masteryFor } from '../lib/mastery';
import { daysAgo } from '../lib/date';
import { uid, useStore } from '../store';
import { useNav } from '../nav';
import { Accent, colors, layout, soft } from '../theme';
import { withPin } from './PinGate';

const input = { minHeight: layout.tap, borderRadius: 16, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.white, paddingHorizontal: 16, fontSize: 17, color: colors.ink } as const;

const BLEND_CUES: Record<string, { cue: string; emoji: string; accent: Accent }> = {
  tr: { cue: 'Tap tongue tip behind top teeth for /t/, then pull tongue back for /r/.', emoji: '🚂', accent: 'coral' },
  dr: { cue: 'Tap tongue for /d/, then pull tongue tip back into mouth for /r/.', emoji: '🥁', accent: 'sky' },
  sp: { cue: 'Make a quiet snake hissing sound /s/, then pop your lips for /p/.', emoji: '🕷️', accent: 'violet' },
  st: { cue: 'Hiss /s/ through teeth, then tap tongue behind top teeth for /t/.', emoji: '⭐', accent: 'sunny' },
  sk: { cue: 'Smile and hiss /s/, then lift back of tongue for /k/.', emoji: '🛹', accent: 'teal' },
  sc: { cue: 'Smile and hiss /s/, then lift back of tongue for /k/.', emoji: '🛹', accent: 'teal' },
  sm: { cue: 'Smile and hiss /s/, then close lips together and hum /m/.', emoji: '😊', accent: 'pink' },
  sn: { cue: 'Hiss /s/, then hold tongue against roof of mouth for /n/.', emoji: '🐌', accent: 'green' },
  sw: { cue: 'Hiss /s/, then round your lips into a small circle for /w/.', emoji: '🏊', accent: 'sky' },
  sl: { cue: 'Smile and hiss /s/, then slide tongue tip up behind teeth for /l/.', emoji: '🛝', accent: 'violet' },
  bl: { cue: 'Press lips together for /b/, then lift tongue tip up for /l/.', emoji: '🎈', accent: 'coral' },
  cl: { cue: 'Back of tongue up for /k/, then bring tongue tip forward for /l/.', emoji: '👏', accent: 'teal' },
  fl: { cue: 'Bite bottom lip gently with top teeth for /f/, then lift tongue for /l/.', emoji: '🌸', accent: 'pink' },
  gl: { cue: 'Back of tongue for /g/, then tip behind front teeth for /l/.', emoji: '🧤', accent: 'green' },
  pl: { cue: 'Pop lips for /p/, then lift tongue tip behind top teeth for /l/.', emoji: '✈️', accent: 'sky' },
  br: { cue: 'Voice lips for /b/, then pull tongue tip back for /r/.', emoji: '🧹', accent: 'coral' },
  cr: { cue: 'Cough sound /k/ in back of throat, then slide tongue back for /r/.', emoji: '🦀', accent: 'sunny' },
  fr: { cue: 'Teeth on bottom lip for /f/, then pull tongue back for /r/.', emoji: '🐸', accent: 'green' },
  gr: { cue: 'Gargle sound /g/ in throat, then curl tongue for /r/.', emoji: '🍇', accent: 'violet' },
  pr: { cue: 'Pop lips for /p/, then curl tongue tip back for /r/.', emoji: '🎁', accent: 'pink' },
  str: { cue: 'Hiss /s/, tap /t/, then curl tongue back for /r/.', emoji: '🍓', accent: 'coral' },
  spl: { cue: 'Hiss /s/, pop lips /p/, then lift tongue for /l/.', emoji: '💦', accent: 'sky' },
  spr: { cue: 'Hiss /s/, pop lips /p/, then pull tongue back for /r/.', emoji: '🌱', accent: 'green' },
  scr: { cue: 'Hiss /s/, cough /k/ in back, then curl tongue for /r/.', emoji: '🐿️', accent: 'sunny' },
  th: { cue: 'Put tongue gently between teeth and blow soft air.', emoji: '👅', accent: 'pink' },
  sh: { cue: 'Round lips into a donut and make the quiet "shh" sound.', emoji: '🤫', accent: 'violet' },
  ch: { cue: 'Stop air with tongue tip, then burst through rounded lips.', emoji: '🚂', accent: 'coral' },
  wh: { cue: 'Round lips into a tight circle and blow gentle warm air.', emoji: '💨', accent: 'sky' },
};

const POPULAR_SOUND_EMOJIS = [
  '🐍', '🗣️', '👄', '💬', '🎤', '🔊', '🐝', '🐦', '⭐', '🌟',
  '🚂', '🥁', '🎈', '✈️', '🚗', '🚀', '🕷️', '🌸', '🐸', '🍇',
  '🦀', '🍓', '🐶', '🐱', '🦁', '🐰', '🐻', '🐬',
  '🐟', '🍪', '🍎', '⚽', '🎸', '🌈', '👑', '💎', '🔔', '🎯'
];

const POPULAR_WORD_EMOJIS = [
  '🐶', '🐱', '👶', '👩', '👨', '👵', '👴', '🧸', '🚗', '🍎',
  '🍕', '🍦', '🍪', '⭐', '🎈', '⚽', '🌟', '🚂', '🌸', '🍌',
  '🍓', '🥛', '🚲', '👟', '🦋', '🐘', '🦄', '🎂', '🎁', '🏠',
  '🧃', '🍭', '🍔', '🥪', '🦁', '🐰', '🐼', '🐸', '🦆', '🦖',
];

const COMMON_WORD_EMOJIS: Record<string, string> = {
  dog: '🐶', puppy: '🐶', bella: '🐶', doggy: '🐶', pup: '🐶',
  cat: '🐱', kitty: '🐱', kitten: '🐱',
  baby: '👶', mom: '👩', mommy: '👩', mama: '👩', mother: '👩',
  dad: '👨', daddy: '👨', papa: '👨', father: '👨',
  grandma: '👵', nana: '👵', granny: '👵', grandpa: '👴', poppy: '👴',
  bear: '🧸', teddy: '🧸', toy: '🧸',
  car: '🚗', truck: '🚚', bus: '🚌', train: '🚂', plane: '✈️', bike: '🚲',
  apple: '🍎', banana: '🍌', cookie: '🍪', pizza: '🍕', icecream: '🍦', milk: '🥛', juice: '🧃',
  cake: '🎂', candy: '🍭', burger: '🍔', sandwich: '🥪',
  star: '⭐', ball: '⚽', balloon: '🎈', flower: '🌸', house: '🏠', shoe: '👟',
  water: '💧', sun: '☀️', tree: '🌳', book: '📖', heart: '❤️',
  frog: '🐸', duck: '🦆', lion: '🦁', bunny: '🐰', rabbit: '🐰', dino: '🦖', dinosaur: '🦖',
};

function guessEmojiForWord(w: string): string | null {
  const clean = w.toLowerCase().trim();
  if (COMMON_WORD_EMOJIS[clean]) return COMMON_WORD_EMOJIS[clean];
  for (const [key, val] of Object.entries(COMMON_WORD_EMOJIS)) {
    if (clean.includes(key)) return val;
  }
  return null;
}

function CustomWordsInner() {
  const { s, profile, set, allSounds, addCustomSound, deleteCustomSound } = useStore();
  const { go, openSound } = useNav();
  const speak = useSpeak();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const [soundId, setSoundId] = useState('s');
  const [position, setPosition] = useState<Position>('initial');
  const [soundTouched, setSoundTouched] = useState(false);
  const [posTouched, setPosTouched] = useState(false);
  const [emojiTouched, setEmojiTouched] = useState(false);
  const [word, setWord] = useState('');
  const [emoji, setEmoji] = useState('⭐');
  const [sentence, setSentence] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [image, setImage] = useState<string | undefined>();
  const [voice, setVoice] = useState<string | undefined>();
  const [rec, setRec] = useState(false);
  const [savedBanner, setSavedBanner] = useState<{ word: string; soundId: string; position: Position } | null>(null);
  const recorder = useAudioRecorder(MOBILE_VOICE_RECORDER_OPTIONS);

  // New Custom Sound state
  const [showAddSound, setShowAddSound] = useState(false);
  const [newSoundSymbol, setNewSoundSymbol] = useState('');
  const [newSoundEmoji, setNewSoundEmoji] = useState('⭐');
  const [newSoundCue, setNewSoundCue] = useState('');
  const [newSoundAccent, setNewSoundAccent] = useState<Accent>('coral');
  const [newSoundPositions, setNewSoundPositions] = useState<Position[]>(POSITIONS);

  useEffect(() => () => {
    if (rec) {
      recorder.stop().catch(() => {});
      setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    }
  }, [rec, recorder]);

  const handleSoundSymbolChange = (sym: string) => {
    setNewSoundSymbol(sym);
    const clean = sym.toLowerCase().replace(/[^a-z0-9_]/g, '');
    const match = BLEND_CUES[clean];
    if (match) {
      setNewSoundCue(match.cue);
      setNewSoundEmoji(match.emoji);
      setNewSoundAccent(match.accent);
    } else if (clean.endsWith('r') && clean.length >= 2) {
      setNewSoundCue('Make starting sound, then pull tongue tip back into the mouth for /r/.');
    } else if (clean.endsWith('l') && clean.length >= 2) {
      setNewSoundCue('Make starting sound, then lift tongue tip up behind top front teeth for /l/.');
    } else if (clean.startsWith('s') && clean.length >= 2) {
      setNewSoundCue('Start with quiet snake hissing sound /s/, then say the second sound.');
    }
  };

  const pickPhoto = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] });
      if (!r.canceled && r.assets[0]) setImage(await persistFile(r.assets[0].uri, 'img'));
    } catch {}
  };

  const takePhoto = async () => {
    try {
      const p = await ImagePicker.requestCameraPermissionsAsync();
      if (!p.granted) return Alert.alert('Camera permission', 'Allow camera access to snap a photo.');
      const r = await ImagePicker.launchCameraAsync({ quality: 0.7, allowsEditing: true, aspect: [1, 1] });
      if (!r.canceled && r.assets[0]) setImage(await persistFile(r.assets[0].uri, 'img'));
    } catch {}
  };

  const toggleVoice = async () => {
    if (rec) {
      setRec(false);
      try {
        await recorder.stop();
        if (recorder.uri) setVoice(await persistFile(recorder.uri, 'voice'));
      } catch {}
      setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true, shouldRouteThroughEarpiece: false }).catch(() => {});
      return;
    }
    try {
      stopAllPlayback();
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && !window.isSecureContext) {
          Alert.alert('Microphone requires HTTPS', 'Open this site over HTTPS to record your voice.');
          return;
        }
      } else {
        let p = await getRecordingPermissionsAsync();
        if (!p.granted) p = await requestRecordingPermissionsAsync();
        if (!p.granted) {
          if (p.canAskAgain === false) {
            Alert.alert('Microphone is off', 'Allow microphone access for Angel Artic in Phone Settings.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: () => { openMicSettings(); } },
            ]);
          } else {
            Alert.alert('Microphone is off', 'Allow the microphone when prompted to record your voice.');
          }
          return;
        }
      }
      try {
        const st = recorder.getStatus();
        if (st.isRecording || (Platform.OS !== 'web' && st.canRecord)) await recorder.stop();
      } catch {}
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, shouldRouteThroughEarpiece: false });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setRec(true);
    } catch (e: any) {
      setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true, shouldRouteThroughEarpiece: false }).catch(() => {});
      const msg = String(e?.message ?? e ?? '');
      const name = String(e?.name ?? '');
      if (/notallowed|permission/i.test(msg) || /NotAllowedError|PermissionDeniedError/i.test(name)) {
        Alert.alert('Microphone is off', 'Allow microphone access in your browser or phone settings to record.');
      } else {
        Alert.alert('Microphone error', 'Could not start recording. Close any other app using the microphone and try again.');
      }
    }
  };

  const mine = s.custom.filter((c) => c.profileId === profile?.id);
  const selectedSound = allSounds.find((x) => x.id === soundId);
  const availablePositions = selectedSound?.positions ?? POSITIONS;

  const startEdit = (c: any) => {
    setSavedBanner(null);
    setEditingId(c.id);
    setWord(c.word);
    setEmoji(c.emoji || '⭐');
    setSoundId(c.soundId);
    setSoundTouched(true);
    setPosTouched(true);
    setEmojiTouched(true);
    const editSound = allSounds.find((x) => x.id === c.soundId);
    setPosition(clampPosition(c.position, editSound?.positions ?? POSITIONS));
    setImage(c.imageUri);
    setVoice(c.voiceUri);
    setSentence(isDefaultSentence(c.sentence, c.word) ? '' : c.sentence);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const resetForm = () => {
    setEditingId(null);
    setWord('');
    setEmoji('⭐');
    setSentence('');
    setImage(undefined);
    setVoice(undefined);
    setSoundTouched(false);
    setPosTouched(false);
    setEmojiTouched(false);
  };

  const saveWord = () => {
    if (!word.trim() || !profile) return;
    const targetSound = allSounds.find((x) => x.id === soundId);
    const nextPos = clampPosition(position, targetSound?.positions ?? POSITIONS);
    const entry = createCustomWordEntry({
      id: editingId ?? `c-${uid()}`,
      profileId: profile.id,
      soundId,
      position: nextPos,
      availablePositions: targetSound?.positions ?? POSITIONS,
      word,
      emoji,
      sentence,
      imageUri: image,
      voiceUri: voice,
    });

    if (editingId) {
      set((st) => ({
        ...st,
        custom: st.custom.map((item) => (item.id === editingId ? entry : item)),
      }));
      setSavedBanner({ word: entry.word, soundId: entry.soundId, position: entry.position });
      resetForm();
      return;
    }

    set((st) => ({
      ...st,
      custom: [...st.custom, entry],
    }));
    setSavedBanner({ word: entry.word, soundId: entry.soundId, position: entry.position });
    resetForm();
  };

  const confirmDelete = (id: string, wordName: string) => {
    Alert.alert(
      'Delete Custom Word?',
      `Remove "${wordName}" and its recordings?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (editingId === id) resetForm();
            set((st) => ({ ...st, custom: st.custom.filter((x) => x.id !== id) }));
          },
        },
      ]
    );
  };

  const playCustomWord = (c: { word: string; voiceUri?: string }) => {
    if (c.voiceUri) playUri(c.voiceUri, { onError: () => speak(c.word) });
    else speak(c.word);
  };

  const practiceCustomWord = (wordId: string) => {
    if (s.micChecked) go('Record', { wordId, mode: 'custom' });
    else go('MicCheck', { next: { name: 'Record', params: { wordId, mode: 'custom' } } });
  };

  return (
    <Screen title={editingId ? 'Edit Custom Word' : 'Custom Words'} onBack scrollRef={scrollRef}>
      <Muted>Add your family words, pets, or names with real photos and your own voice!</Muted>

      {/* Saved Confirmation Banner */}
      {savedBanner && (
        <Card accent="green" style={{ gap: 8 }}>
          <Row style={{ alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <T k="bodyBold" color={colors.ink}>✅ "{savedBanner.word}" saved for {profile?.name ?? 'child'}!</T>
              <Muted k="caption">
                Added to My Words on Home and /{savedBanner.soundId}/ Words ({positionLabel(savedBanner.position)}).
              </Muted>
            </View>
            <Button small outline label="✕" onPress={() => setSavedBanner(null)} color="green" />
          </Row>
          <Row style={{ gap: 8 }}>
            <Button
              small
              label={`Open /${savedBanner.soundId}/ Words`}
              color="teal"
              onPress={() => openSound(savedBanner.soundId)}
            />
          </Row>
        </Card>
      )}

      {/* Editing Banner */}
      {editingId && (
        <Row style={{ alignItems: 'center', justifyContent: 'space-between', backgroundColor: soft.violet, padding: 12, borderRadius: 16 }}>
          <T k="bodyBold" color={colors.violet}>✏️ Editing "{word}"</T>
          <Button small outline label="✕ Cancel Edit" onPress={resetForm} color="coral" />
        </Row>
      )}

      {/* Quick Idea Starters */}
      <View style={{ gap: 6, marginTop: 4 }}>
        <T k="caption" color={colors.muted} style={{ letterSpacing: 0.8, fontFamily: 'Nunito_800ExtraBold' }}>
          💡 QUICK IDEAS (TAP TO PRE-FILL):
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {[
            { label: '🐶 Pet: Bella', word: 'Bella', emoji: '🐶', sound: 'b', pos: 'initial', sent: 'Bella is a happy puppy.' },
            { label: '👩 Mommy', word: 'Mommy', emoji: '👩', sound: 'm', pos: 'initial', sent: 'I love Mommy.' },
            { label: '👨 Daddy', word: 'Daddy', emoji: '👨', sound: 'd', pos: 'initial', sent: 'Daddy reads with me.' },
            { label: '🍪 Cookie', word: 'Cookie', emoji: '🍪', sound: 'k', pos: 'initial', sent: 'I want a yummy cookie.' },
            { label: '🧸 Teddy', word: 'Teddy', emoji: '🧸', sound: 't', pos: 'initial', sent: 'My soft teddy bear.' },
          ].map((preset) => (
            <Chip
              key={preset.label}
              label={preset.label}
              on={false}
              onPress={() => {
                setSavedBanner(null);
                setWord(preset.word);
                setEmoji(preset.emoji);
                setSoundId(preset.sound);
                setPosition(preset.pos as Position);
                setSentence(preset.sent);
                setSoundTouched(true);
                setPosTouched(true);
                setEmojiTouched(true);
              }}
              color="violet"
            />
          ))}
        </View>
      </View>

      {/* Target Sound Selector */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
        <T k="heading" style={{ flexShrink: 1 }}>1. Choose target sound</T>
        {!showAddSound && (
          <Button
            small
            outline
            label="+ Add Custom Sound"
            color="coral"
            onPress={() => setShowAddSound(true)}
            style={{ minHeight: 40, paddingHorizontal: 14 }}
          />
        )}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {allSounds.map((x) => (
          <Chip
            key={x.id}
            label={`${x.label}${x.group === 'Custom' ? ' ' + x.emoji : ''}`}
            on={soundId === x.id}
            onPress={() => {
              setSoundId(x.id);
              setSoundTouched(true);
              setPosition((cur) => clampPosition(cur, x.positions));
            }}
            color={x.accent}
          />
        ))}
      </View>

      {/* Inline Create Custom Sound Form */}
      {showAddSound && (
        <Card accent="coral" style={{ gap: 10, marginTop: 4 }}>
          <Row style={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <T k="bodyBold" color={colors.coral} style={{ flex: 1, minWidth: 180 }}>✨ Create Custom Sound or Blend</T>
            <Button small outline label="✕ Close" color="coral" onPress={() => setShowAddSound(false)} />
          </Row>
          <Muted k="caption">Add target blends like /tr/, /bl/, /sp/, /cl/, /dr/ or any speech target you want to practice.</Muted>

          <T k="caption" color={colors.ink}>Sound symbol (letters):</T>
          <TextInput
            value={newSoundSymbol}
            onChangeText={handleSoundSymbolChange}
            placeholder="e.g. tr, bl, sp, cl, dr, th..."
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            style={input}
          />

          <T k="caption" color={colors.ink}>Emoji icon (tap to select or type):</T>
          <Row style={{ alignItems: 'center', gap: 10 }}>
            <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: soft[newSoundAccent], alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors[newSoundAccent] }}>
              <Pic emoji={newSoundEmoji || '⭐'} size={34} />
            </View>
            <TextInput
              value={newSoundEmoji}
              onChangeText={setNewSoundEmoji}
              placeholder="Pick or type emoji"
              placeholderTextColor={colors.muted}
              style={[input, { flex: 1 }]}
            />
          </Row>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
            {POPULAR_SOUND_EMOJIS.map((em) => (
              <Pressable
                key={em}
                onPress={() => setNewSoundEmoji(em)}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: newSoundEmoji === em ? soft[newSoundAccent] : colors.white,
                  borderWidth: newSoundEmoji === em ? 2 : 1,
                  borderColor: newSoundEmoji === em ? colors[newSoundAccent] : colors.border,
                }}
              >
                <Pic emoji={em} size={25} />
              </Pressable>
            ))}
          </View>

          <T k="caption" color={colors.ink}>Accent Color:</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {(['coral', 'teal', 'violet', 'sunny', 'pink', 'sky', 'green'] as Accent[]).map((c) => (
              <Chip key={c} label={c} on={newSoundAccent === c} onPress={() => setNewSoundAccent(c)} color={c} />
            ))}
          </View>

          <View style={{ gap: 4 }}>
            <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <T k="caption" color={colors.ink}>Parent tip / cue for child:</T>
              {newSoundCue.length > 0 && (
                <Pressable onPress={() => setNewSoundCue('')}>
                  <T k="caption" color={colors.coral}>Clear</T>
                </Pressable>
              )}
            </Row>
            <TextInput
              value={newSoundCue}
              onChangeText={setNewSoundCue}
              placeholder="e.g. Slide tongue back, then round lips"
              placeholderTextColor={colors.muted}
              multiline
              style={[input, { minHeight: 64, paddingTop: 10, paddingBottom: 10 }]}
            />
            <Muted k="caption" style={{ fontStyle: 'italic' }}>
              💡 Auto-fills based on sound! You can customize or change it anytime.
            </Muted>
          </View>

          <T k="caption" color={colors.ink}>Available positions in words:</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {POSITIONS.map((pos) => {
              const on = newSoundPositions.includes(pos);
              return (
                <Chip
                  key={pos}
                  label={positionLabel(pos)}
                  on={on}
                  color={newSoundAccent}
                  onPress={() => {
                    if (on && newSoundPositions.length === 1) return;
                    const next = on
                      ? newSoundPositions.filter((p) => p !== pos)
                      : POSITIONS.filter((p) => p === pos || newSoundPositions.includes(p));
                    setNewSoundPositions(next);
                  }}
                />
              );
            })}
          </View>

          <Button
            label="Save & Use This Sound"
            color="coral"
            onPress={() => {
              const clean = newSoundSymbol.toLowerCase().replace(/[^a-z0-9_]/g, '');
              if (!clean) {
                return Alert.alert('Missing sound symbol', 'Please enter a sound symbol, like "tr" or "bl".');
              }
              if (allSounds.some((x) => x.id === clean)) {
                const existing = allSounds.find((x) => x.id === clean)!;
                setSoundId(clean);
                setSoundTouched(true);
                setPosition((cur) => clampPosition(cur, existing.positions));
                setShowAddSound(false);
                return Alert.alert('Sound exists', `/${clean}/ is already in your sounds list!`);
              }
              const created = createCustomSound(clean, newSoundEmoji, newSoundCue, newSoundAccent, newSoundPositions);
              addCustomSound(created);
              setSoundId(clean);
              setSoundTouched(true);
              setPosition((cur) => clampPosition(cur, created.positions));
              setNewSoundSymbol('');
              setNewSoundCue('');
              setNewSoundPositions(POSITIONS);
              setShowAddSound(false);
            }}
          />
        </Card>
      )}

      {/* Delete button if current sound is a custom sound */}
      {s.customSounds?.some((x) => x.id === soundId) && (
        <Row style={{ alignItems: 'center', justifyContent: 'space-between', backgroundColor: soft.coral, padding: 10, borderRadius: 14 }}>
          <T k="caption" color={colors.coral}>Custom Sound /{soundId}/ is selected</T>
          <Button
            small
            outline
            label="🗑️ Delete Sound"
            color="coral"
            onPress={() => {
              Alert.alert(
                'Delete Custom Sound?',
                `Remove custom sound /${soundId}/? Words targeting this sound will stay in your custom words.`,
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => {
                      deleteCustomSound(soundId);
                      setSoundId('s');
                    },
                  },
                ],
              );
            }}
          />
        </Row>
      )}

      {/* Word Position */}
      <T k="heading" style={{ marginTop: 4 }}>2. Sound position in word</T>
      <View style={{ flexDirection: 'row', gap: 8, width: '100%' }}>
        {availablePositions.map((p) => {
          const short = positionLabel(p);
          const sub = p === 'initial' ? 'Initial' : p === 'medial' ? 'Medial' : 'Final';
          const on = position === p;
          return (
            <Pressable
              key={p}
              onPress={() => { setPosition(p); setPosTouched(true); }}
              style={{
                flex: 1,
                minHeight: 48,
                paddingVertical: 6,
                paddingHorizontal: 4,
                borderRadius: 999,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: on ? colors.violet : colors.white,
                borderWidth: 2,
                borderColor: colors.violet,
              }}
            >
              <T k="bodyBold" color={on ? colors.white : colors.ink} style={{ textAlign: 'center', fontSize: 13 }}>
                {short}
              </T>
              <T k="caption" color={on ? 'rgba(255,255,255,0.85)' : colors.muted} style={{ fontSize: 10, textAlign: 'center' }}>
                ({sub})
              </T>
            </Pressable>
          );
        })}
      </View>
      {availablePositions.length < 3 && (
        <Muted k="caption">
          /{soundId}/ is practised in {availablePositions.map(positionLabel).join(' & ')} positions.
        </Muted>
      )}

      {/* Word and Emoji Input */}
      <T k="heading" style={{ marginTop: 4 }}>3. Word & picture</T>
      <TextInput
        value={word}
        onChangeText={(val) => {
          setWord(val);
          if (!editingId) {
            const guess = guessSoundForWord(val, allSounds);
            if (guess) {
              if (!soundTouched) setSoundId(guess.soundId);
              if (!posTouched && !soundTouched) setPosition(guess.pos);
            }
            const guessedEmoji = guessEmojiForWord(val);
            if (!emojiTouched) {
              setEmoji(guessedEmoji ?? '⭐');
            }
          }
        }}
        placeholder="Word name (e.g. Bella, Daddy, Oreo, Apple)"
        placeholderTextColor={colors.muted}
        style={input}
      />

      <T k="caption" color={colors.ink}>Picture icon / Emoji (tap to pick or type):</T>
      <Row style={{ alignItems: 'center', gap: 10 }}>
        <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: soft.coral, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.coral }}>
          <Pic emoji={emoji || '⭐'} size={32} />
        </View>
        <TextInput
          value={emoji}
          onChangeText={(val) => { setEmoji(val); setEmojiTouched(true); }}
          placeholder="Pick emoji below or type (e.g. 🐶)"
          placeholderTextColor={colors.muted}
          style={[input, { flex: 1 }]}
        />
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
        {POPULAR_WORD_EMOJIS.map((em) => (
          <Pressable
            key={em}
            onPress={() => { setEmoji(em); setEmojiTouched(true); }}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: emoji === em ? soft.coral : colors.white,
              borderWidth: emoji === em ? 2 : 1,
              borderColor: emoji === em ? colors.coral : colors.border,
            }}
          >
            <Pic emoji={em} size={24} />
          </Pressable>
        ))}
      </View>

      <TextInput
        value={sentence}
        onChangeText={setSentence}
        placeholder={`Practice sentence (e.g. ${word.trim() ? `${word.trim()} is so sweet!` : 'Bella is a good puppy'})`}
        placeholderTextColor={colors.muted}
        style={input}
      />

      {/* Photo Attachment & Preview */}
      {image ? (
        <Row style={{ alignItems: 'center', gap: 12, backgroundColor: soft.teal, padding: 10, borderRadius: 16 }}>
          <WordPic w={{ emoji: '⭐', imageUri: image }} size={64} />
          <View style={{ flex: 1 }}>
            <T k="bodyBold" color={colors.teal}>Photo attached ✓</T>
            <Muted k="caption">Will be shown on the main page & during practice</Muted>
          </View>
          <Button small outline label="✕ Remove" onPress={() => setImage(undefined)} color="coral" />
        </Row>
      ) : (
        <View style={{ gap: 4 }}>
          <Row style={{ gap: 8 }}>
            <Button small outline label="📷 Gallery Photo" onPress={pickPhoto} color="teal" style={{ flex: 1 }} />
            <Button small outline label="📸 Take Photo" onPress={takePhoto} color="teal" style={{ flex: 1 }} />
          </Row>
          <Muted k="caption" style={{ fontStyle: 'italic' }}>💡 Tip: Close-up photos of family, pets, or favorite toys work best!</Muted>
        </View>
      )}

      {/* Voice Recording Attachment & Preview */}
      <T k="heading" style={{ marginTop: 4 }}>4. Parent voice recording</T>
      {rec ? (
        <Card accent="coral" style={{ alignItems: 'center', gap: 8 }}>
          <T k="heading" color={colors.coral}>🔴 Recording your voice...</T>
          <Muted>Say "{word.trim() || 'the word'}" clearly into the microphone</Muted>
          <Button label="⏹ Stop Recording" onPress={toggleVoice} color="coral" />
        </Card>
      ) : voice ? (
        <Row style={{ alignItems: 'center', gap: 12, backgroundColor: soft.sky, padding: 10, borderRadius: 16 }}>
          <T style={{ fontSize: 26 }}>🎙️</T>
          <View style={{ flex: 1 }}>
            <T k="bodyBold" color={colors.sky}>Voice recorded ✓</T>
            <Muted k="caption">Plays when your child listens to this word</Muted>
          </View>
          <Button small label="▶ Listen" onPress={() => playUri(voice)} color="sky" />
          <Button small outline label="✕ Change" onPress={() => setVoice(undefined)} color="coral" />
        </Row>
      ) : (
        <View style={{ gap: 4 }}>
          <Button small outline label="🎙️ Record pronunciation" onPress={toggleVoice} color="coral" />
          <Muted k="caption" style={{ fontStyle: 'italic' }}>💡 Tip: Speak clearly at your natural pace in a quiet room.</Muted>
        </View>
      )}

      <Button
        label={editingId ? '💾 Update Custom Word' : '✨ Save & Add Custom Word'}
        onPress={saveWord}
        disabled={!word.trim()}
        color="coral"
        style={{ marginTop: 8 }}
      />

      {/* List of saved custom words */}
      <T k="heading" style={{ marginTop: 16 }}>My Custom Words ({mine.length})</T>
      {mine.length === 0 && <Muted>No custom words added yet. Add one above to see it here and on the main page!</Muted>}
      {mine.map((c) => {
        const stats = wordStats(profile?.attempts || [], c.id);
        return (
          <Card key={c.id} style={{ gap: 12 }}>
            <Row style={{ alignItems: 'center', gap: 12 }}>
              <WordPic w={c} size={54} />
              <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                <T k="heading" style={{ flexShrink: 1 }}>{c.word}</T>
                <Muted k="caption">
                  Sound /{c.soundId}/ · {positionLabel(c.position)} · {c.voiceUri ? '🎙️ Parent voice' : '🔊 Auto voice'}
                </Muted>
                {!isDefaultSentence(c.sentence, c.word) && (
                  <Muted k="caption" numberOfLines={2}>“{c.sentence}”</Muted>
                )}
                {stats.tries > 0 ? (
                  <Pill
                    label={`🎯 ${stats.label}`}
                    color={stats.avg! >= 80 ? 'green' : stats.avg! >= 60 ? 'sunny' : 'coral'}
                  />
                ) : (
                  <Pill label="New ⭐" color="teal" />
                )}
              </View>
            </Row>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <Button small label="🔊 Listen" onPress={() => playCustomWord(c)} color="sky" />
              <Button small label="Practise" onPress={() => practiceCustomWord(c.id)} color="teal" />
              <Button small outline label="✏️ Edit" onPress={() => startEdit(c)} color="violet" />
              <Button small outline label="🗑️ Delete" onPress={() => confirmDelete(c.id, c.word)} color="coral" />
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

function WeeklyInner() {
  const { s, profile, allSounds } = useStore();
  const week = new Set(Array.from({ length: 7 }, (_, i) => daysAgo(i)));
  const att = (profile?.attempts ?? []).filter((a) => week.has(a.day));
  const rows = allSounds.map((x) => {
    const mine = att.filter((a) => a.soundId === x.id);
    const sc = mine.filter((a) => a.status === 'scored');
    return { x, scored: sc.length, acc: sc.length ? Math.round(sc.reduce((n, a) => n + a.score, 0) / sc.length) : 0, noSound: mine.length - sc.length, mastery: masteryFor(profile?.attempts ?? [], x.id).level };
  }).filter((r) => r.scored || r.noSound);
  const pdf = async () => {
    const from = [...week].sort()[0], to = [...week].sort().slice(-1)[0];
    const html = buildReportHtml({ name: profile?.name ?? '', from, to, attempts: att as any, mastery: Object.fromEntries(rows.map((r) => [r.x.id, r.mastery])) });
    try {
      if (Platform.OS === 'web') return await Print.printAsync({ html });
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
    } catch { Alert.alert('Could not make the PDF', 'Please try again.'); }
  };
  const csv = ['sound,scored_attempts,accuracy,no_sound_heard,mastery', ...rows.map((r) => `${r.x.label},${r.scored},${r.acc},${r.noSound},${r.mastery}`)].join('\n');
  return (
    <Screen title="Weekly Report" onBack>
      <Muted>{profile?.name} · last 7 days · accuracy counts scored tries only. Practice scores, not a clinical assessment.</Muted>
      {rows.length === 0 && <Muted>No tries this week yet.</Muted>}
      {rows.map((r) => (
        <Card key={r.x.id} accent={r.x.accent}>
          <T k="heading">{r.x.label} · {r.mastery}</T>
          <Muted>{r.scored} scored · {r.acc}% accuracy · {r.noSound} no sound heard</Muted>
        </Card>
      ))}
      <Button label="📄 Share PDF report" onPress={pdf} disabled={!rows.length} color="coral" />
      <Button label="Share report (CSV)" outline onPress={() => Share.share({ message: csv, title: 'Angel Artic weekly report' })} disabled={!rows.length} />
    </Screen>
  );
}

export const CustomWords = withPin(CustomWordsInner, 'Custom Words');
export const WeeklyReport = withPin(WeeklyInner, 'Weekly Report');
