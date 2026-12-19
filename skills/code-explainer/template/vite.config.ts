import {defineConfig} from 'vite';
import canvasCommons from '@canvas-commons/vite-plugin';
import webcodecs from '@canvas-commons/webcodecs';

export default defineConfig({
  plugins: [
    canvasCommons(),
    // Lets the editor's Render button produce an MP4 in the browser.
    // (The @canvas-commons/ffmpeg 0.4.0 plugin stops the editor loading, so it's left out.)
    webcodecs(),
  ],
});
