import { clamp } from './geometry';
import type { Rect, Size } from './geometry';

export const HANDLE_IDS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const;
export type Handle = (typeof HANDLE_IDS)[number];

interface HandleSpec {
  readonly top: boolean;
  readonly right: boolean;
  readonly bottom: boolean;
  readonly left: boolean;
}

// Which edges each handle moves.
const HANDLES: Record<Handle, HandleSpec> = {
  n: { top: true, right: false, bottom: false, left: false },
  ne: { top: true, right: true, bottom: false, left: false },
  e: { top: false, right: true, bottom: false, left: false },
  se: { top: false, right: true, bottom: true, left: false },
  s: { top: false, right: false, bottom: true, left: false },
  sw: { top: false, right: false, bottom: true, left: true },
  w: { top: false, right: false, bottom: false, left: true },
  nw: { top: true, right: false, bottom: false, left: true },
};

export function resizeRect(
  start: Rect,
  handle: Handle,
  dx: number,
  dy: number,
  minSize: Size,
  bounds: Size,
): Rect {
  const edges = HANDLES[handle];
  let left = start.x;
  let top = start.y;
  let right = start.x + start.width;
  let bottom = start.y + start.height;

  // Each edge stops at the board and at the minimum size measured from the opposite edge.
  if (edges.left) left = clamp(left + dx, 0, right - minSize.width);
  if (edges.right) right = clamp(right + dx, left + minSize.width, bounds.width);
  if (edges.top) top = clamp(top + dy, 0, bottom - minSize.height);
  if (edges.bottom) bottom = clamp(bottom + dy, top + minSize.height, bounds.height);

  return { x: left, y: top, width: right - left, height: bottom - top };
}
