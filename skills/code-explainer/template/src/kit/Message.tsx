import {Layout, Line, Node, NodeProps, Rect, Txt} from '@canvas-commons/2d';
import {all, createRef, ThreadGenerator, Vector2} from '@canvas-commons/core';
import {edgeOf, facingSides, Side} from './geometry';
import {colors, fonts, sizes, timing} from './theme';

export type Payload = Record<string, string | number | boolean | null>;

export interface MessageProps extends NodeProps {
  /** What it is: `save(message)`, `POST /messages`, `onChange`, `return row`. */
  label: string;
  /** The concrete data it carries. Shown when you call `open()`. */
  payload?: Payload;
  color?: string;
}

export interface TravelOptions {
  /** Which side of each box to leave and arrive at. Worked out automatically if omitted. */
  sides?: [Side, Side];
  duration?: number;
  /** Leave a faint arrow behind showing the route taken. Default true. */
  trail?: boolean;
}

/**
 * Data moving between boxes: a request, event, prop, or return value.
 *
 * Add it to the same parent as the boxes' common space (usually the view),
 * then `travel()` it from one box to another. It keeps its identity the whole
 * way, which is what lets the viewer follow one concrete example.
 */
export class Message extends Node {
  private readonly pill = createRef<Rect>();
  private readonly card = createRef<Rect>();
  private readonly labelTxt = createRef<Txt>();
  private readonly fieldTxts = new Map<string, Txt>();
  private readonly color: string;
  /** Trails left behind by `travel`, oldest first. */
  readonly trails: Line[] = [];

  constructor({label, payload = {}, color = colors.data, ...rest}: MessageProps) {
    super(rest);
    this.color = color;

    this.add(
      <Rect
        ref={this.pill}
        layout
        padding={[10, 22]}
        radius={999}
        fill={colors.background}
        stroke={color}
        lineWidth={sizes.stroke}
      >
        <Txt ref={this.labelTxt} text={label} fill={color} fontFamily={fonts.code} fontSize={sizes.small + 2} />
      </Rect>,
    );

    const entries = Object.entries(payload);
    this.add(
      <Rect
        ref={this.card}
        layout
        direction="column"
        gap={4}
        padding={[12, 18]}
        radius={10}
        fill={colors.panelRaised}
        stroke={color}
        lineWidth={2}
        opacity={0}
        scale={0}
        y={() => this.pill().height() / 2 + 10 + this.card().height() / 2}
      >
        {entries.map(([key, value]) => (
          <Layout layout gap={10}>
            <Txt text={`${key}:`} fill={colors.muted} fontFamily={fonts.code} fontSize={sizes.small} />
            <Txt
              ref={(t: Txt) => this.fieldTxts.set(key, t)}
              text={format(value)}
              fill={colors.text}
              fontFamily={fonts.code}
              fontSize={sizes.small}
            />
          </Layout>
        ))}
      </Rect>,
    );
  }

  /** Pops the payload card open under the label. */
  *open(duration = timing.normal): ThreadGenerator {
    if (this.fieldTxts.size === 0) return;
    yield* all(this.card().opacity(1, duration), this.card().scale(1, duration));
  }

  /** Folds the payload card away again. */
  *close(duration = timing.quick): ThreadGenerator {
    yield* all(this.card().opacity(0, duration), this.card().scale(0, duration));
  }

  /** Changes one payload value in place, with a brief flash so the change is seen. */
  *setField(key: string, value: Payload[string], flash: string = colors.focus): ThreadGenerator {
    const txt = this.fieldTxts.get(key);
    if (!txt) return;
    yield* all(txt.text(format(value), timing.normal), txt.fill(flash, timing.quick).wait(0.5).to(colors.text, timing.quick));
  }

  /** Changes the label, e.g. from `save(msg)` to `return id`. */
  *relabel(label: string, duration = timing.normal): ThreadGenerator {
    yield* this.labelTxt().text(label, duration);
  }

  /** Recolours the whole message, e.g. red when it turns into an error. */
  *recolor(color: string, duration = timing.quick): ThreadGenerator {
    yield* all(
      this.pill().stroke(color, duration),
      this.labelTxt().fill(color, duration),
      this.card().stroke(color, duration),
    );
  }

  /** Places the message just outside `box`, ready to travel. Call before `appear()`. */
  placeAt(box: Layout, side: Side): this {
    const space = this.parent();
    this.position(this.outside(box, side, space));
    return this;
  }

  *appear(duration = timing.quick): ThreadGenerator {
    this.opacity(0).scale(0.6);
    yield* all(this.opacity(1, duration), this.scale(1, duration));
  }

  *disappear(duration = timing.quick): ThreadGenerator {
    yield* all(this.opacity(0, duration), this.scale(0.6, duration));
  }

  /**
   * Moves from `from` to `to`, drawing an arrow along the way.
   * Both boxes and this message must share a common ancestor; the message's parent is used as the space.
   */
  *travel(from: Layout, to: Layout, {sides, duration = timing.slow, trail = true}: TravelOptions = {}): ThreadGenerator {
    const space = this.parent();
    const [fromSide, toSide] = sides ?? facingSides(from, to, space);
    const start = this.outside(from, fromSide, space);
    const end = this.outside(to, toSide, space);
    const lineStart = edgeOf(from, fromSide, space, 6);
    const lineEnd = edgeOf(to, toSide, space, 6);

    const line = (
      <Line points={[lineStart, lineEnd]} stroke={this.color} lineWidth={3} endArrow arrowSize={14} end={0} opacity={0.9} />
    ) as Line;
    space.add(line);
    line.moveBelow(this);

    // Glide to the starting edge first if we're not already there, rather than jumping.
    if (this.position().sub(start).magnitude > 2) {
      yield* this.position(start, timing.quick);
    }
    yield* all(this.position(end, duration), line.end(1, duration));

    if (trail) {
      yield* line.opacity(0.25, timing.quick);
      this.trails.push(line);
    } else {
      yield* line.opacity(0, timing.quick);
      line.remove();
    }
  }

  /** Fades out every trail this message has left. */
  *clearTrails(duration = timing.quick): ThreadGenerator {
    yield* all(...this.trails.map(t => t.opacity(0, duration)));
    this.trails.forEach(t => t.remove());
    this.trails.length = 0;
  }

  /** The point just outside a box's edge where the pill's centre should sit. */
  private outside(box: Layout, side: Side, space: Node): Vector2 {
    const pill = this.pill().size();
    const horizontal = side === 'left' || side === 'right';
    const gap = (horizontal ? pill.x : pill.y) / 2 + 14;
    return edgeOf(box, side, space, gap);
  }
}

function format(value: Payload[string]): string {
  if (typeof value === 'string') return `"${value}"`;
  return String(value);
}
