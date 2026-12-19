import {Line, LineProps} from '@canvas-commons/2d';
import {SignalValue, ThreadGenerator, Vector2} from '@canvas-commons/core';
import {colors, timing} from './theme';

export interface PointerProps extends LineProps {
  /** Where it starts. Pass a function to have it follow a moving node. */
  from: SignalValue<Vector2>;
  to: SignalValue<Vector2>;
  color?: string;
  /** How much the arrow bows. 0 for straight. */
  bend?: number;
}

/**
 * An arrow linking two things, typically a line of code to the box or value it affects.
 *
 * ```tsx
 * <Pointer from={() => panel().lineAnchor(42, view)} to={() => repo().edge('left', view)} />
 * ```
 */
export class Pointer extends Line {
  constructor({from, to, color = colors.focus, bend = 0.15, ...rest}: PointerProps) {
    const value = (v: SignalValue<Vector2>) => (typeof v === 'function' ? (v as () => Vector2)() : v);
    super({
      points: [
        from,
        () => {
          const a = value(from);
          const b = value(to);
          const mid = a.add(b).scale(0.5);
          const normal = b.sub(a).perpendicular.normalized;
          return mid.add(normal.scale(a.sub(b).magnitude * bend));
        },
        to,
      ],
      radius: 400,
      stroke: color,
      lineWidth: 4,
      endArrow: true,
      arrowSize: 16,
      lineDash: [14, 10],
      end: 0,
      ...rest,
    });
  }

  *reveal(duration = timing.normal): ThreadGenerator {
    yield* this.end(1, duration);
  }

  *hide(duration = timing.quick): ThreadGenerator {
    yield* this.opacity(0, duration);
    this.end(0);
    this.opacity(1);
  }
}
