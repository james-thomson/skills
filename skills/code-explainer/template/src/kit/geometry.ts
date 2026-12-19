import {Layout, Node} from '@canvas-commons/2d';
import {Vector2} from '@canvas-commons/core';

export type Side = 'left' | 'right' | 'top' | 'bottom' | 'center';

const direction: Record<Side, [number, number]> = {
  left: [-1, 0],
  right: [1, 0],
  top: [0, -1],
  bottom: [0, 1],
  center: [0, 0],
};

/**
 * A point on the edge of `node`, expressed in `space`'s local coordinates.
 *
 * Use it inside a function (`() => edgeOf(box, 'right', view)`) and the point
 * will follow the node as it moves, because the transforms it reads are signals.
 */
export function edgeOf(node: Layout, side: Side, space: Node, gap = 0): Vector2 {
  const [dx, dy] = direction[side];
  const size = node.size();
  const local = new Vector2(dx * (size.x / 2 + gap), dy * (size.y / 2 + gap));
  return local
    .transformAsPoint(node.localToWorld())
    .transformAsPoint(space.worldToLocal());
}

/** Converts a point from `from`'s local space into `to`'s local space. */
export function convertPoint(point: Vector2, from: Node, to: Node): Vector2 {
  return point.transformAsPoint(from.localToWorld()).transformAsPoint(to.worldToLocal());
}

/** Picks which sides to join two boxes by, based on where they sit relative to each other. */
export function facingSides(a: Layout, b: Layout, space: Node): [Side, Side] {
  const pa = edgeOf(a, 'center', space);
  const pb = edgeOf(b, 'center', space);
  const d = pb.sub(pa);
  if (Math.abs(d.x) >= Math.abs(d.y)) {
    return d.x >= 0 ? ['right', 'left'] : ['left', 'right'];
  }
  return d.y >= 0 ? ['bottom', 'top'] : ['top', 'bottom'];
}
