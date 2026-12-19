import {Txt, TxtProps} from '@canvas-commons/2d';
import {sound, ThreadGenerator, useTime, waitFor} from '@canvas-commons/core';
import {Line} from './narration';
import {colors, fonts, sizes, timing} from './theme';

/**
 * One line of narration at the bottom of the screen, optionally spoken.
 *
 * Keep captions under about 12 words. If a caption is explaining what's
 * moving, the motion probably isn't clear enough yet.
 */
export class Caption extends Txt {
  /** Scene time (seconds) when the current spoken line finishes. */
  private speakingUntil = 0;

  constructor(props: TxtProps = {}) {
    super({
      text: '',
      fill: colors.text,
      fontFamily: fonts.ui,
      fontSize: sizes.caption,
      textAlign: 'center',
      y: 470,
      ...props,
    });
  }

  /**
   * Shows a caption, and speaks it if it's a narration `Line` with a clip.
   *
   * Returns as soon as the text is on screen, so animations can play while
   * the voice talks. It waits for any previous line to finish first, so lines
   * never talk over each other. Call `finish()` to wait for the voice explicitly.
   */
  *say(line: string | Line, duration = timing.normal): ThreadGenerator {
    yield* this.finish();

    const text = typeof line === 'string' ? line : line.text;
    if (this.text() !== '') {
      yield* this.opacity(0, duration / 2);
    }
    this.text(text);

    if (typeof line !== 'string') {
      if (line.audio) sound(line.audio).play();
      this.speakingUntil = useTime() + line.duration;
    }
    yield* this.opacity(1, duration / 2);
  }

  /** Waits until the current line has finished being spoken (no-op for plain text). */
  *finish(extraPause = 0): ThreadGenerator {
    const left = this.speakingUntil - useTime();
    if (left > 0) yield* waitFor(left);
    if (extraPause > 0) yield* waitFor(extraPause);
  }

  *clear(duration = timing.quick): ThreadGenerator {
    yield* this.finish();
    yield* this.opacity(0, duration);
    this.text('');
  }
}
