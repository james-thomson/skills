import {Rect, RectProps, Txt} from '@canvas-commons/2d';
import {all, createRef, ThreadGenerator} from '@canvas-commons/core';
import {colors, fonts, sizes, timing} from './theme';

export interface StateCardProps extends RectProps {
  /** What the value is: `rows in messages table`, `cache size`, `isDirty`. */
  label: string;
  value: string | number | boolean;
}

/**
 * The current value of something important. Changes in place with a flash,
 * so the viewer sees *that* it changed as well as what to.
 */
export class StateCard extends Rect {
  private readonly valueTxt = createRef<Txt>();

  constructor({label, value, ...rest}: StateCardProps) {
    super({
      layout: true,
      direction: 'column',
      alignItems: 'center',
      gap: 6,
      padding: [18, 30],
      fill: colors.panel,
      stroke: colors.border,
      lineWidth: sizes.stroke,
      radius: sizes.radius,
      ...rest,
    });
    this.add(<Txt text={label} fill={colors.muted} fontFamily={fonts.ui} fontSize={sizes.small} />);
    this.add(
      <Txt ref={this.valueTxt} text={String(value)} fill={colors.text} fontFamily={fonts.code} fontSize={48} fontWeight={700} />,
    );
  }

  /**
   * Sets a new value. `tone` colours the flash: use `colors.removed` for
   * "this is the bug", `colors.added` for "this is the fix".
   */
  *set(value: string | number | boolean, tone: string = colors.focus): ThreadGenerator {
    yield* all(
      this.valueTxt().text(String(value), timing.quick),
      this.valueTxt().fill(tone, timing.quick),
      this.stroke(tone, timing.quick),
      this.scale(1.08, 0.15).to(1, 0.25),
    );
  }

  /** Back to neutral colours, keeping the value. */
  *calm(duration = timing.quick): ThreadGenerator {
    yield* all(this.valueTxt().fill(colors.text, duration), this.stroke(colors.border, duration));
  }
}
