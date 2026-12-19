/**
 * Piper: free, offline, runs on the CPU. https://github.com/OHF-Voice/piper1-gpl
 * Install: pip install piper-tts   (the voice model downloads automatically on first use)
 * Voices to try: en_GB-alan-medium, en_GB-northern_english_male-medium, en_GB-jenny_dioco-medium,
 *   en_GB-cori-high, en_US-lessac-medium. Full list: https://rhasspy.github.io/piper-samples/
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {has, run} from '../run.mjs';

const expand = p => p.replace(/^~(?=$|\/)/, os.homedir());

export default {
  name: 'piper',
  extension: 'wav',

  /** Anything that changes how lines sound; used to decide what needs regenerating. */
  fingerprint: s => `piper|${s.voice}|${s.lengthScale ?? 1}|${s.sentenceSilence ?? 0.25}`,

  prepare(s) {
    if (!has('piper')) {
      throw new Error("Piper isn't installed. Run: pip install piper-tts   (or re-run the installer with --with-voice)");
    }
    const dir = expand(s.voicesDir);
    const model = path.join(dir, `${s.voice}.onnx`);
    if (!fs.existsSync(model)) {
      console.log(`  downloading Piper voice ${s.voice} to ${dir} (one-off)…`);
      fs.mkdirSync(dir, {recursive: true});
      // The module was renamed from piper to piper_tts; try the new name first.
      let lastError;
      for (const module of ['piper_tts.download_voices', 'piper.download_voices']) {
        try {
          run('python3', ['-m', module, s.voice, '--data-dir', dir]);
          lastError = undefined;
          break;
        } catch (e) {
          lastError = e;
        }
      }
      if (lastError || !fs.existsSync(model)) {
        const reason = String(lastError?.message ?? '').trim().split('\n').pop();
        throw new Error(
          `Couldn't download the Piper voice "${s.voice}".\n` +
            `  ${reason}\n` +
            `  Check the voice name and your internet connection, or download ${s.voice}.onnx and\n` +
            `  ${s.voice}.onnx.json from https://huggingface.co/rhasspy/piper-voices into ${dir}`,
        );
      }
    }
  },

  synthesize(text, outFile, s) {
    run(
      'piper',
      [
        '-m', s.voice,
        '--data-dir', expand(s.voicesDir),
        '--length-scale', String(s.lengthScale ?? 1),
        '--sentence-silence', String(s.sentenceSilence ?? 0.25),
        '-f', outFile,
      ],
      {input: text},
    );
  },
};
