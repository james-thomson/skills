/**
 * Headless still renderer used to check layouts without opening the editor.
 * Served by `npm start` at /tools/stills.html; driven by tools/stills.py.
 */
import project from '../src/project.ts?project';
import {Player, Stage, Vector2} from '@canvas-commons/core';

const size = new Vector2(1920, 1080);
const fps = 30;
const player = new Player(project, {size, fps, resolutionScale: 1, range: [0, Infinity], audioOffset: 0});
player.togglePlayback(false);
const stage = new Stage();
stage.configure({size, resolutionScale: 1, colorSpace: 'srgb', background: '#14161b'});
document.body.appendChild(stage.finalBuffer);

let rendered: (() => void) | null = null;
player.onRender.subscribe(async () => {
  await stage.render(player.playback.currentScene, player.playback.previousScene);
  rendered?.();
});

const w = window as any;
w.ready = new Promise<void>(resolve => {
  const off = player.onDurationChanged.subscribe(d => {
    if (d > 0) {
      w.duration = d;
      resolve();
    }
  });
  void off;
});
w.capture = (frame: number) =>
  new Promise<string>(resolve => {
    rendered = () => {
      if (player.onFrameChanged.current === frame || player.playback.frame === frame) {
        rendered = null;
        resolve(stage.finalBuffer.toDataURL('image/jpeg', 0.85));
      }
    };
    player.requestSeek(frame);
  });
w.fps = fps;

/** Voice clips the current scene has scheduled: [{audio, offset (s)}]. Used to check narration timing. */
w.sounds = () =>
  player.playback.currentScene.sounds.getSounds().map(s => ({audio: s.audio, offset: Math.round(s.offset * 100) / 100}));
