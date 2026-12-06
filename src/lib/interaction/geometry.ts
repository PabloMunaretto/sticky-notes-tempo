export interface Point {
  readonly x: number;
  readonly y: number;
}

// Client and board coordinates differ by the board's offset; the brand stops them being mixed.
export type ClientPoint = Point & { readonly space: 'client' };
export type BoardPoint = Point & { readonly space: 'board' };

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Rect extends Point, Size {}

// When max < min the lower bound wins.
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

export function clampRect(rect: Rect, bounds: Size): Rect {
  return {
    ...rect,
    x: clamp(rect.x, 0, bounds.width - rect.width),
    y: clamp(rect.y, 0, bounds.height - rect.height),
  };
}

export function moveRect(rect: Rect, dx: number, dy: number, bounds: Size): Rect {
  return clampRect({ ...rect, x: rect.x + dx, y: rect.y + dy }, bounds);
}

function clampPoint(point: Point, bounds: Size): Point {
  return { x: clamp(point.x, 0, bounds.width), y: clamp(point.y, 0, bounds.height) };
}

// The minimum size is applied before clampRect, which shifts the note back inside the board.
export function rectFromPoints(a: Point, b: Point, minSize: Size, bounds: Size): Rect {
  const from = clampPoint(a, bounds);
  const to = clampPoint(b, bounds);
  return clampRect(
    {
      x: Math.min(from.x, to.x),
      y: Math.min(from.y, to.y),
      width: Math.max(Math.abs(from.x - to.x), minSize.width),
      height: Math.max(Math.abs(from.y - to.y), minSize.height),
    },
    bounds,
  );
}

export function containsPoint(rect: Rect, point: Point): boolean {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

export function toClientPoint(event: { clientX: number; clientY: number }): ClientPoint {
  return { x: event.clientX, y: event.clientY } as ClientPoint;
}

export function toBoardPoint(client: ClientPoint, boardRect: Point): BoardPoint {
  return { x: client.x - boardRect.x, y: client.y - boardRect.y } as BoardPoint;
}
