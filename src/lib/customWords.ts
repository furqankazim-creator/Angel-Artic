import type { Position, Sound, Word } from '../data/sounds.ts';
import type { Attempt, CustomWord } from '../store.tsx';

export function positionLabel(pos: Position): 'Start' | 'Middle' | 'End' {
  return pos === 'initial' ? 'Start' : pos === 'medial' ? 'Middle' : 'End';
}

export function clampPosition(pos: Position, available: Position[]): Position {
  if (!available.length) return pos;
  return available.includes(pos) ? pos : available[0];
}

export interface WordStats {
  tries: number;
  avg: number | null;
  label: string;
}

/** Summarises scored practice attempts for a specific word. */
export function wordStats(attempts: Pick<Attempt, 'wordId' | 'status' | 'score'>[], wordId: string): WordStats {
  const scored = attempts.filter((a) => a.wordId === wordId && a.status === 'scored');
  const tries = scored.length;
  const avg = tries > 0 ? Math.round(scored.reduce((sum, a) => sum + a.score, 0) / tries) : null;
  const label = tries > 0 ? `${tries} ${tries === 1 ? 'try' : 'tries'} · ${avg}%` : 'New ⭐';
  return { tries, avg, label };
}

/** Resolves whether playback should use the parent's recording or text-to-speech. */
export function resolveWordAudio(w: Pick<Word, 'word' | 'voiceUri'>): { type: 'recording'; uri: string } | { type: 'tts'; text: string } {
  const uri = w.voiceUri?.trim();
  if (uri) return { type: 'recording', uri };
  return { type: 'tts', text: w.word };
}

export const defaultSentenceForWord = (word: string) => `Say "${word.trim()}".`;

export function isDefaultSentence(sentence: string | undefined, word: string): boolean {
  const s = sentence?.trim().toLowerCase();
  if (!s) return true;
  return s === `say "${word.trim().toLowerCase()}".` || s === `say "${word.trim().toLowerCase()}"`;
}

/** Suggests a matching sound and position for a typed word, respecting sound-specific positions. */
export function guessSoundForWord(word: string, sounds: Sound[] = []): { soundId: string; pos: Position } | null {
  const clean = word.trim().toLowerCase();
  if (!clean) return null;

  // Prefer multi-letter custom sounds or digraphs first (longest match at start).
  const multi = sounds
    .filter((s) => s.id.length >= 2)
    .sort((a, b) => b.id.length - a.id.length);
  for (const snd of multi) {
    if (clean.startsWith(snd.id)) {
      return { soundId: snd.id, pos: clampPosition('initial', snd.positions) };
    }
  }

  for (const prefix of ['sh', 'ch', 'th'] as const) {
    if (clean.startsWith(prefix)) {
      const snd = sounds.find((s) => s.id === prefix);
      return { soundId: prefix, pos: clampPosition('initial', snd?.positions ?? ['initial', 'medial', 'final']) };
    }
  }

  const first = clean[0];
  const mapped = first === 'c' || first === 'k' ? 'k' : first;
  if (['p', 'b', 'm', 't', 'd', 'n', 'k', 'g', 'f', 'v', 's', 'z', 'r', 'l', 'h', 'w', 'y', 'j'].includes(mapped)) {
    const snd = sounds.find((s) => s.id === mapped);
    return { soundId: mapped, pos: clampPosition('initial', snd?.positions ?? ['initial', 'medial', 'final']) };
  }
  return null;
}

export function createCustomWordEntry(input: {
  id: string;
  profileId: string;
  soundId: string;
  position: Position;
  availablePositions?: Position[];
  word: string;
  emoji?: string;
  sentence?: string;
  imageUri?: string;
  voiceUri?: string;
}): CustomWord {
  const cleanWord = input.word.trim().replace(/\s+/g, ' ');
  const cleanSentence = input.sentence?.trim() || defaultSentenceForWord(cleanWord);
  const pos = input.availablePositions?.length ? clampPosition(input.position, input.availablePositions) : input.position;
  return {
    id: input.id,
    profileId: input.profileId,
    soundId: input.soundId,
    position: pos,
    word: cleanWord,
    emoji: input.emoji?.trim() || '⭐',
    sentence: cleanSentence,
    custom: true,
    imageUri: input.imageUri,
    voiceUri: input.voiceUri,
  };
}
