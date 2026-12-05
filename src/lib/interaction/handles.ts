import { clamp } from './geometry';
import type { Rect, Size } from './geometry';

export const HANDLE_IDS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const;
export type Handle = (typeof HANDLE_IDS)[number];

interface HandleSpec {
  readonly cursor: string;
  readonly top: boolean;
  readonly right: boolean;
  readonly bottom: boolean;
  readonly left: boolean;
}

// Resize math and rendering both read this table.
export const HANDLES: Record<Handle, HandleSpec> = {
  n: { cursor: 'ns-resize', top: true, right: false, bottom: false, left: false },
  ne: { cursor: 'nesw-resize', top: true, right: true, bottom: false, left: false },
  e: { cursor: 'ew-resize', top: false, right: true, bottom: false, left: false },
  se: { cursor: 'nwse-resize', top: false, right: true, bottom: true, left: false },
  s: { cursor: 'ns-resize', top: false, right: false, bottom: true, left: false },
  sw: { cursor: 'nesw-resize', top: false, right: false, bottom: true, left: true },
  w: { cursor: 'ew-resize', top: false, right: false, bottom: false, left: true },
  nw: { cursor: 'nwse-resize', top: true, right: false, bottom: false, left: true },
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
