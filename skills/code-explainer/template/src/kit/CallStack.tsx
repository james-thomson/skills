import {Rect, RectProps, Txt} from '@canvas-commons/2d';
import {all, createRef, ThreadGenerator} from '@canvas-commons/core';
import {colors, fonts, sizes, timing} from './theme';

export interface CallStackProps extends RectProps {
  title?: string;
}

/**
 * Frames pushing and popping. The newest frame is on top and highlighted;
 * frames below it stay put when one is pushed or popped.
 */
export class CallStack extends Rect {
  private readonly frames: Rect[] = [];
  private readonly well = createRef<Rect>();

  constructor({title = 'call stack', ...rest}: CallStackProps) {
    super({
      layout: true,
      direction: 'column',
      gap: 10,
      width: 440,
      height: 420,
      ...rest,
    });
    this.add(<Txt text={title} fill={colors.muted} fontFamily={fonts.ui} fontSize={sizes.small} />);
    this.add(
      <Rect
        ref={this.well}
        layout
        // column-reverse: first frame sits at the bottom, so pushing never moves older frames.
        direction="column-reverse"
        gap={8}
        padding={16}
        grow={1}
        width="100%"
        radius={sizes.radius}
        stroke={colors.border}
        lineWidth={2}
        lineDash={[8, 8]}
      />,
    );
  }

  /** Pushes a frame like `MessageService.save(msg)`. */
  *push(name: string, detail?: string, duration = timing.normal): ThreadGenerator {
    const previous = this.frames[this.frames.length - 1];
    const frame = (
      <Rect
        layout
        direction="column"
        gap={2}
        padding={[12, 16]}
        width="100%"
        radius={8}
        fill={colors.panelRaised}
        stroke={colors.focus}
        lineWidth={2}
        opacity={0}
      >
        <Txt text={name} fill={colors.text} fontFamily={fonts.code} fontSize={sizes.small - 2} />
        {detail ? <Txt text={detail} fill={colors.muted} fontFamily={fonts.code} fontSize={sizes.small - 4} /> : null}
      </Rect>
    ) as Rect;
    this.well().add(frame);
    this.frames.push(frame);

    yield* all(frame.opacity(1, duration), previous ? previous.stroke(colors.border, duration) : null);
  }

  /** Pops the top frame. */
  *pop(duration = timing.quick): ThreadGenerator {
    const frame = this.frames.pop();
    if (!frame) return;
    const next = this.frames[this.frames.length - 1];
    yield* all(frame.opacity(0, duration), next ? next.stroke(colors.focus, duration) : null);
    frame.remove();
  }

  /** Pops everything, e.g. between two runs of the same flow. */
  *clear(duration = timing.quick): ThreadGenerator {
    const all_ = this.frames.splice(0);
    yield* all(...all_.map(f => f.opacity(0, duration)));
    all_.forEach(f => f.remove());
  }

  get depth(): number {
    return this.frames.length;
  }
}
