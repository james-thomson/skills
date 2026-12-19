/**
 * placeholder: no voice, just silence of roughly the right length. Needs nothing installed.
 * Handy for timing a scene before you've set up a real voice.
 */
import {writeSilentWav} from '../wav.mjs';

export default {
  name: 'placeholder',
  extension: 'wav',
  fingerprint: s => `placeholder|${s.wordsPerSecond ?? 2.6}`,
  prepare() {},
  synthesize(text, outFile, s) {
    const words = text.trim().split(/\s+/).length;
    writeSilentWav(outFile, words / (s.wordsPerSecond ?? 2.6) + 0.3);
  },
};
