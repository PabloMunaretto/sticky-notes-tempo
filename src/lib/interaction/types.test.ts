import { describe, expect, it } from 'vitest';
import { toBoardPoint, toClientPoint } from './geometry';
import type { BoardPoint, Point } from './geometry';
import type { Gesture } from './gestureMachine';

// These cases only compile because the types reject them; `pnpm typecheck` is the assertion.
describe('type safety', () => {
  it('keeps client and board coordinates apart', () => {
    const client = toClientPoint({ clientX: 10, clientY: 20 });
    const board = toBoardPoint(client, { x: 4, y: 4 });
    const needsBoard = (point: BoardPoint) => point;
    needsBoard(board);
    // @ts-expect-error a client point is not a board point
    needsBoard(client);
    // @ts-expect-error a plain point is not a board point
    needsBoard({ x: 1, y: 2 } satisfies Point);
  });

  it('rejects gestures with missing fields', () => {
    const origin = toBoardPoint(toClientPoint({ clientX: 0, clientY: 0 }), { x: 0, y: 0 });
    const rect = { x: 0, y: 0, width: 1, height: 1 };
    // @ts-expect-error a dragging gesture needs the id of the note it moves
    const missingId: Gesture<string> = {
      kind: 'dragging',
      origin,
      start: rect,
      preview: rect,
      overTrash: false,
    };
    expect(missingId.kind).toBe('dragging');
  });
});
