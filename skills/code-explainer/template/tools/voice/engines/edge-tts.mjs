/**
 * edge-tts: Microsoft Edge's online neural voices. Free and very natural, but it's an
 * unofficial use of Microsoft's service, needs internet, and sends the text to Microsoft.
 * Install: pip install edge-tts   and   sudo apt install ffmpeg   (used to convert to WAV)
 * British voices: en-GB-RyanNeural, en-GB-SoniaNeural, en-GB-LibbyNeural, en-GB-ThomasNeural.
 * List them all: edge-tts --list-voices | grep en-GB
 */
import fs from 'node:fs';
import {has, run} from '../run.mjs';

export default {
  name: 'edge-tts',
  extension: 'wav',

  fingerprint: s => `edge-tts|${s.voice}|${s.rate ?? '+0%'}|${s.pitch ?? '+0Hz'}`,

  prepare() {
    if (!has('edge-tts')) throw new Error("edge-tts isn't installed. Run: pip install edge-tts");
    if (!has('ffmpeg')) throw new Error("ffmpeg isn't installed (needed to convert edge-tts output). Run: sudo apt install ffmpeg");
  },

  synthesize(text, outFile, s) {
    const mp3 = outFile.replace(/\.wav$/, '.tmp.mp3');
    try {
      run('edge-tts', [
        '--voice', s.voice,
        `--rate=${s.rate ?? '+0%'}`,
        `--pitch=${s.pitch ?? '+0Hz'}`,
        '--text', text,
        '--write-media', mp3,
      ]);
      run('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp3, '-ac', '1', '-ar', '24000', outFile]);
    } finally {
      fs.rmSync(mp3, {force: true});
    }
  },
};
