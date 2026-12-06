import { containsPoint, moveRect, rectFromPoints } from './geometry';
import type { BoardPoint, Point, Rect, Size } from './geometry';
import { resizeRect } from './handles';
import type { Handle } from './handles';

export interface GestureConfig {
  readonly bounds: Size;
  readonly minSize: Size;
  readonly threshold: number;
  // Null when the board has no drop target.
  readonly trash: Rect | null;
}

export type PressTarget<Id> =
  | { readonly kind: 'board' }
  | { readonly kind: 'note'; readonly id: Id; readonly rect: Rect }
  | { readonly kind: 'handle'; readonly id: Id; readonly rect: Rect; readonly handle: Handle };

export type Gesture<Id> =
  | { readonly kind: 'idle' }
  | { readonly kind: 'pressing'; readonly origin: Point; readonly target: PressTarget<Id> }
  | { readonly kind: 'creating'; readonly origin: Point; readonly preview: Rect }
  | {
      readonly kind: 'dragging';
      readonly id: Id;
      readonly origin: Point;
      readonly start: Rect;
      readonly preview: Rect;
      readonly overTrash: boolean;
    }
  | {
      readonly kind: 'resizing';
      readonly id: Id;
      readonly origin: Point;
      readonly start: Rect;
      readonly handle: Handle;
      readonly preview: Rect;
    };

export type GestureEvent<Id> =
  | { readonly type: 'press'; readonly point: BoardPoint; readonly target: PressTarget<Id> }
  | { readonly type: 'move'; readonly point: BoardPoint }
  | { readonly type: 'release'; readonly point: BoardPoint }
  | { readonly type: 'cancel' };

export type Outcome<Id> =
  | { readonly kind: 'created'; readonly rect: Rect }
  | { readonly kind: 'moved'; readonly id: Id; readonly rect: Rect }
  | { readonly kind: 'resized'; readonly id: Id; readonly rect: Rect }
  | { readonly kind: 'deleted'; readonly id: Id };

export interface Transition<Id> {
  readonly gesture: Gesture<Id>;
  readonly outcome: Outcome<Id> | null;
}

export const IDLE = { kind: 'idle' } as const;

function stay<Id>(gesture: Gesture<Id>): Transition<Id> {
  return { gesture, outcome: null };
}

function toIdle<Id>(outcome: Outcome<Id> | null = null): Transition<Id> {
  return { gesture: IDLE, outcome };
}

function exceedsThreshold(origin: Point, point: Point, threshold: number): boolean {
  return Math.hypot(point.x - origin.x, point.y - origin.y) >= threshold;
}

function startGesture<Id>(
  origin: Point,
  target: PressTarget<Id>,
  config: GestureConfig,
): Gesture<Id> {
  switch (target.kind) {
    case 'board':
      return {
        kind: 'creating',
        origin,
        preview: rectFromPoints(origin, origin, config.minSize, config.bounds),
      };
    case 'note':
      return {
        kind: 'dragging',
        id: target.id,
        origin,
        start: target.rect,
        preview: target.rect,
        overTrash: false,
      };
    case 'handle':
      return {
        kind: 'resizing',
        id: target.id,
        origin,
        start: target.rect,
        handle: target.handle,
        preview: target.rect,
      };
  }
}

function follow<Id>(gesture: Gesture<Id>, point: Point, config: GestureConfig): Gesture<Id> {
  switch (gesture.kind) {
    case 'creating':
      return {
        ...gesture,
        preview: rectFromPoints(gesture.origin, point, config.minSize, config.bounds),
      };
    case 'dragging':
      return {
        ...gesture,
        preview: moveRect(
          gesture.start,
          point.x - gesture.origin.x,
          point.y - gesture.origin.y,
          config.bounds,
        ),
        // Uses the raw pointer: the preview is clamped to the board, the trash may overhang it.
        overTrash: config.trash !== null && containsPoint(config.trash, point),
      };
    case 'resizing':
      return {
        ...gesture,
        preview: resizeRect(
          gesture.start,
          gesture.handle,
          point.x - gesture.origin.x,
          point.y - gesture.origin.y,
          config.minSize,
          config.bounds,
        ),
      };
    case 'idle':
    case 'pressing':
      return gesture;
  }
}

function finish<Id>(gesture: Gesture<Id>): Transition<Id> {
  switch (gesture.kind) {
    case 'creating':
      return toIdle({ kind: 'created', rect: gesture.preview });
    case 'dragging':
      return toIdle(
        gesture.overTrash
          ? { kind: 'deleted', id: gesture.id }
          : { kind: 'moved', id: gesture.id, rect: gesture.preview },
      );
    case 'resizing':
      return toIdle({ kind: 'resized', id: gesture.id, rect: gesture.preview });
    case 'idle':
    case 'pressing':
      return toIdle();
  }
}

export function transition<Id>(
  gesture: Gesture<Id>,
  event: GestureEvent<Id>,
  config: GestureConfig,
): Transition<Id> {
  switch (event.type) {
    case 'press':
      // A second press means another pointer; the gesture in progress keeps going.
      return gesture.kind === 'idle'
        ? stay({ kind: 'pressing', origin: event.point, target: event.target })
        : stay(gesture);
    case 'move':
      if (gesture.kind === 'pressing') {
        if (!exceedsThreshold(gesture.origin, event.point, config.threshold)) return stay(gesture);
        const started = startGesture(gesture.origin, gesture.target, config);
        return stay(follow(started, event.point, config));
      }
      return stay(follow(gesture, event.point, config));
    case 'release':
      // The pointer-up position can be newer than the last move, and a press released
      // far away with no move event must still cross the threshold.
      return finish(transition(gesture, { type: 'move', point: event.point }, config).gesture);
    case 'cancel':
      return toIdle();
  }
}
