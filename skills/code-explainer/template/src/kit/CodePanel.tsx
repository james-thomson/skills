import {Code, Layout, Node, Rect, RectProps, Txt, lines} from '@canvas-commons/2d';
import {
  all,
  createRef,
  ThreadGenerator,
  Vector2,
  waitFor,
} from '@canvas-commons/core';
import {convertPoint} from './geometry';
import {highlighters, Language} from './highlight';
import {colors, fonts, sizes, timing} from './theme';

export interface CodePanelProps extends RectProps {
  /** Shown in the header, e.g. `MessageService.java`. */
  file: string;
  code: string;
  language?: Language;
  /**
   * The file line number of the snippet's first line. Lets you highlight by
   * real line numbers (the ones in the storyboard's `Source:`), not snippet offsets.
   */
  startLine?: number;
  fontSize?: number;
}

/**
 * A file or snippet with syntax highlighting.
 *
 * Highlights by real file line numbers, dims everything else, and can morph to
 * a new version while marking removed lines red and added lines green.
 */
export class CodePanel extends Rect {
  readonly startLine: number;
  readonly codeNode = createRef<Code>();
  private readonly marks = createRef<Node>();
  private readonly fileLabel = createRef<Txt>();

  constructor({file, code, language = 'java', startLine = 1, fontSize = sizes.code, ...rest}: CodePanelProps) {
    super({
      layout: true,
      direction: 'column',
      fill: colors.panel,
      stroke: colors.border,
      lineWidth: sizes.stroke,
      radius: sizes.radius,
      clip: true,
      ...rest,
    });
    this.startLine = startLine;

    this.add(
      <Rect
        layout
        fill={colors.panelRaised}
        padding={[14, 24]}
        alignItems="center"
        gap={12}
        width="100%"
      >
        <Rect size={14} radius={7} fill={colors.muted} opacity={0.6} />
        <Txt ref={this.fileLabel} text={file} fill={colors.muted} fontFamily={fonts.ui} fontSize={sizes.small} />
      </Rect>,
    );
    this.add(
      <Layout padding={[24, 32]}>
        <Node ref={this.marks} />
        <Code
          ref={this.codeNode}
          code={code}
          highlighter={highlighters[language]}
          fontFamily={fonts.code}
          fontSize={fontSize}
        />
      </Layout>,
    );
  }

  /** The underlying Canvas Commons `Code` node, for anything the kit doesn't cover. */
  code(): Code {
    return this.codeNode();
  }

  /** Converts a real file line number to the snippet's 0-based line index. */
  private toIndex(fileLine: number): number {
    return fileLine - this.startLine;
  }

  /** Highlights a range of real file lines and dims the rest. */
  *highlightLines(from: number, to = from, duration = timing.normal): ThreadGenerator {
    yield* this.code().selection(lines(this.toIndex(from), this.toIndex(to)), duration);
  }

  /** Highlights every exact match of `pattern` (string or regex) and dims the rest. */
  *highlightText(pattern: string | RegExp, duration = timing.normal): ThreadGenerator {
    yield* this.code().selection(this.code().findAllRanges(pattern), duration);
  }

  /** Removes any highlight so all code is at full brightness. */
  *clearHighlight(duration = timing.normal): ThreadGenerator {
    yield* this.code().selection(lines(0, Infinity), duration);
  }

  /**
   * Morphs to a new version of the code.
   *
   * Removed lines flash red first, then the code morphs, then added lines are
   * marked green. Green marks stay until `clearMarks()`, so you can talk over them.
   */
  *changeTo(newCode: string, duration = timing.slow): ThreadGenerator {
    const before = this.code().parsed().split('\n');
    const after = newCode.split('\n');
    const {removed, added} = diffLines(before, after);

    yield* this.clearHighlight(timing.quick);

    const removedMarks = removed.map(i => this.markLine(i, colors.removed));
    yield* all(...removedMarks.map(m => m.opacity(1, timing.quick)));
    yield* waitFor(timing.beat * 0.6);

    yield* all(
      this.code().code(newCode, duration),
      ...removedMarks.map(m => m.opacity(0, duration * 0.5)),
    );
    removedMarks.forEach(m => m.remove());

    const addedMarks = added.map(i => this.markLine(i, colors.added));
    yield* all(...addedMarks.map(m => m.opacity(1, timing.quick)));
  }

  /** Fades out any green "added" marks left by `changeTo`. */
  *clearMarks(duration = timing.quick): ThreadGenerator {
    const children = this.marks().children();
    yield* all(...children.map(c => c.opacity(0, duration)));
    children.forEach(c => c.remove());
  }

  /**
   * Where a real file line sits, in `space`'s coordinates. Defaults to just
   * past the panel's right edge, which is where a `Pointer` should start.
   */
  lineAnchor(fileLine: number, space: Node, side: 'left' | 'right' = 'right'): Vector2 {
    const boxes = this.code().getSelectionBBox(lines(this.toIndex(fileLine)));
    const y = boxes.length > 0 ? boxes[0].center.y : 0;
    const lineInPanel = convertPoint(new Vector2(0, y), this.code(), this);
    const x = (side === 'right' ? 1 : -1) * (this.size().x / 2 + 8);
    return convertPoint(new Vector2(x, lineInPanel.y), this, space);
  }

  /** Draws a faint full-width bar behind one snippet line (0-based index). */
  private markLine(index: number, color: string): Rect {
    const code = this.code();
    const boxes = code.getSelectionBBox(lines(index));
    const box = boxes[0];
    const width = code.size().x + 40;
    const center = convertPoint(new Vector2(0, box ? box.center.y : 0), code, this.marks());
    const bar = (
      <Rect
        // Kept out of the flex layout, otherwise the bars push the code around.
        layout={false}
        position={center}
        width={width}
        height={(box?.height ?? sizes.code) + 6}
        radius={6}
        // Low alpha so the code drawn on top stays readable.
        fill={color + '33'}
        opacity={0}
      />
    ) as Rect;
    this.marks().add(bar);
    return bar;
  }
}

/** Line-level diff via longest common subsequence. Returns 0-based indices. */
export function diffLines(before: string[], after: string[]): {removed: number[]; added: number[]} {
  const n = before.length;
  const m = after.length;
  const lcs: number[][] = Array.from({length: n + 1}, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = before[i] === after[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const removed: number[] = [];
  const added: number[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (before[i] === after[j]) {
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      removed.push(i++);
    } else {
      added.push(j++);
    }
  }
  while (i < n) removed.push(i++);
  while (j < m) added.push(j++);
  return {removed, added};
}
