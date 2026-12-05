import { describe, expect, it } from 'vitest';
import { HANDLE_IDS, resizeRect } from './handles';
import type { Handle } from './handles';

const bounds = { width: 800, height: 600 };
const minSize = { width: 80, height: 60 };
const start = { x: 100, y: 100, width: 200, height: 150 };

describe('resizeRect', () => {
  const byDelta: Record<Handle, { x: number; y: number; width: number; height: number }> = {
    n: { x: 100, y: 120, width: 200, height: 130 },
    ne: { x: 100, y: 120, width: 210, height: 130 },
    e: { x: 100, y: 100, width: 210, height: 150 },
    se: { x: 100, y: 100, width: 210, height: 170 },
    s: { x: 100, y: 100, width: 200, height: 170 },
    sw: { x: 110, y: 100, width: 190, height: 170 },
    w: { x: 110, y: 100, width: 190, height: 150 },
    nw: { x: 110, y: 120, width: 190, height: 130 },
  };

  it.each(HANDLE_IDS)('moves only the edges of handle %s', (handle) => {
    expect(resizeRect(start, handle, 10, 20, minSize, bounds)).toEqual(byDelta[handle]);
  });

  it('stops at the minimum size and keeps the opposite edge fixed', () => {
    expect(resizeRect(start, 'nw', 500, 500, minSize, bounds)).toEqual({
      x: 220,
      y: 190,
      width: 80,
      height: 60,
    });
    expect(resizeRect(start, 'se', -500, -500, minSize, bounds)).toEqual({
      x: 100,
      y: 100,
      width: 80,
      height: 60,
    });
  });

  it('stops at the board edges', () => {
    expect(resizeRect(start, 'se', 1000, 1000, minSize, bounds)).toEqual({
      x: 100,
      y: 100,
      width: 700,
      height: 500,
    });
    expect(resizeRect(start, 'nw', -1000, -1000, minSize, bounds)).toEqual({
      x: 0,
      y: 0,
      width: 300,
      height: 250,
    });
  });
});
