import {Node, Rect, RectProps, Txt} from '@canvas-commons/2d';
import {all, createRef, ThreadGenerator, Vector2} from '@canvas-commons/core';
import {edgeOf, Side} from './geometry';
import {colors, fonts, sizes, timing} from './theme';

export interface ServiceBoxProps extends RectProps {
  /** Class, component, service or module name. */
  title: string;
  /** Small label above the title, e.g. `@Service`, `React component`. */
  kind?: string;
  /** A few fields or methods worth showing. Keep it to three or four. */
  members?: string[];
}

/**
 * A class, component, service or module.
 *
 * Stays on screen for the whole video; you change its state (active, dimmed)
 * rather than removing and redrawing it.
 */
export class ServiceBox extends Rect {
  private readonly titleTxt = createRef<Txt>();
  private readonly memberTxts: Txt[] = [];

  constructor({title, kind, members = [], ...rest}: ServiceBoxProps) {
    super({
      layout: true,
      direction: 'column',
      gap: 6,
      padding: [20, 28],
      minWidth: 260,
      fill: colors.panel,
      stroke: colors.border,
      lineWidth: sizes.stroke,
      radius: sizes.radius,
      ...rest,
    });

    if (kind) {
      this.add(<Txt text={kind} fill={colors.muted} fontFamily={fonts.ui} fontSize={sizes.small} />);
    }
    this.add(
      <Txt ref={this.titleTxt} text={title} fill={colors.text} fontFamily={fonts.ui} fontSize={sizes.title} fontWeight={600} />,
    );
    if (members.length > 0) {
      this.add(<Rect height={2} width="100%" fill={colors.border} marginTop={6} marginBottom={4} />);
      for (const member of members) {
        const txt = (<Txt text={member} fill={colors.muted} fontFamily={fonts.code} fontSize={sizes.small} />) as Txt;
        this.memberTxts.push(txt);
        this.add(txt);
      }
    }
  }

  /** Marks this box as the one doing the work right now (orange outline). */
  *activate(duration = timing.quick): ThreadGenerator {
    yield* all(this.stroke(colors.focus, duration), this.opacity(1, duration));
  }

  /** Back to the neutral look. */
  *deactivate(duration = timing.quick): ThreadGenerator {
    yield* all(this.stroke(colors.border, duration), this.opacity(1, duration));
  }

  /** Fades back so the viewer looks elsewhere, without losing their bearings. */
  *dim(duration = timing.quick): ThreadGenerator {
    yield* this.opacity(0.35, duration);
  }

  /** A quick scale bump, for "this one just got called". */
  *pulse(color: string = colors.focus): ThreadGenerator {
    const base = this.stroke();
    yield* all(this.scale(1.06, 0.15).to(1, 0.25), this.stroke(color, 0.15).wait(0.25).to(base, 0.2));
  }

  /** Highlights one member line (matched by text) in a colour. */
  *highlightMember(text: string, color: string = colors.focus, duration = timing.quick): ThreadGenerator {
    const target = this.memberTxts.find(t => t.text().includes(text));
    if (target) yield* target.fill(color, duration);
  }

  /** Changes one member line's text (matched by `match`), flashing it green as a change. */
  *renameMember(match: string, text: string, duration = timing.normal): ThreadGenerator {
    const target = this.memberTxts.find(t => t.text().includes(match));
    if (!target) return;
    yield* all(target.text(text, duration), target.fill(colors.added, timing.quick));
  }

  /** A point on this box's edge in `space`'s coordinates. See `edgeOf`. */
  edge(side: Side, space: Node, gap = 0): Vector2 {
    return edgeOf(this, side, space, gap);
  }
}
