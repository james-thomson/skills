import voiceManifest from '../generated/voice.json';

/** One narration line, ready for `Caption.say()`. */
export interface Line {
  key: string;
  text: string;
  /** URL of the voice clip, or null if it hasn't been generated (or is out of date). */
  audio: string | null;
  /** Seconds the line takes to say: the real clip length, or an estimate if there's no clip. */
  duration: number;
}

interface VoiceEntry {
  file: string;
  duration: number;
  text: string;
}

/**
 * A narration entry: either one string (shown and spoken), or a short caption
 * plus fuller wording for the voice.
 */
export type NarrationEntry = string | {caption: string; say?: string};

const voices = voiceManifest as Record<string, Record<string, VoiceEntry>>;

/** Speaking pace used to estimate timing for lines with no clip yet. */
const WORDS_PER_SECOND = 2.6;

/**
 * Looks up narration lines for a scene.
 *
 * ```ts
 * import lines from '../narration/example.json';
 * const line = narrator('example', lines);
 * yield* caption().say(line('intro'));
 * ```
 *
 * If a line's clip is missing or was generated from different text, you get no audio and an
 * estimated duration instead, so the scene still plays with roughly the right pacing.
 * Run `npm run voice` to (re)generate clips.
 */
export function narrator<T extends Record<string, NarrationEntry>>(scene: string, lines: T) {
  const sceneVoices = voices[scene] ?? {};
  return (key: Exclude<keyof T, `_${string}`> & string): Line => {
    const value = lines[key];
    if (value === undefined) throw new Error(`No narration line "${key}" in scene "${scene}"`);
    const text = typeof value === 'string' ? value : value.caption;
    const spoken = typeof value === 'string' ? value : value.say ?? value.caption;
    const entry = sceneVoices[key];
    // Only use the clip if it was made from the current wording, never a stale one.
    if (entry && entry.text === spoken) {
      return {key, text, audio: entry.file, duration: entry.duration};
    }
    const words = spoken.trim().split(/\s+/).length;
    return {key, text, audio: null, duration: words / WORDS_PER_SECOND + 0.3};
  };
}
