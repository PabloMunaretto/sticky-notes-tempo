import { describe, expect, it } from 'vitest';
import { clamp, clampRect, containsPoint, moveRect, rectFromPoints } from './geometry';

const bounds = { width: 1000, height: 700 };
const minSize = { width: 80, height: 60 };

describe('clamp', () => {
  it('limits a value to the range and lets the lower bound win on an empty range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(5, 8, 3)).toBe(8);
  });
});

describe('clampRect and moveRect', () => {
  const rect = { x: 100, y: 100, width: 200, height: 150 };

  it('keeps a rectangle inside the board', () => {
    expect(clampRect({ ...rect, x: -50, y: 900 }, bounds)).toEqual({ ...rect, x: 0, y: 550 });
    expect(clampRect({ ...rect, x: 950 }, bounds).x).toBe(800);
  });

  it('pins a rectangle larger than the board to the origin', () => {
    expect(clampRect({ x: 40, y: 40, width: 1200, height: 900 }, bounds)).toMatchObject({
      x: 0,
      y: 0,
    });
  });

  it('moves by a delta and stops at the edges', () => {
    expect(moveRect(rect, 30, -20, bounds)).toEqual({ ...rect, x: 130, y: 80 });
    expect(moveRect(rect, -500, -500, bounds)).toEqual({ ...rect, x: 0, y: 0 });
    expect(moveRect(rect, 5000, 5000, bounds)).toEqual({ ...rect, x: 800, y: 550 });
  });
});

describe('rectFromPoints', () => {
  const expected = { x: 100, y: 100, width: 200, height: 150 };

  it.each([
    ['down-right', { x: 100, y: 100 }, { x: 300, y: 250 }],
    ['up-left', { x: 300, y: 250 }, { x: 100, y: 100 }],
    ['down-left', { x: 300, y: 100 }, { x: 100, y: 250 }],
    ['up-right', { x: 100, y: 250 }, { x: 300, y: 100 }],
  ])('normalises a drag %s', (_name, from, to) => {
    expect(rectFromPoints(from, to, minSize, bounds)).toEqual(expected);
  });

  it('raises a small drag to the minimum size', () => {
    const rect = rectFromPoints({ x: 100, y: 100 }, { x: 110, y: 105 }, minSize, bounds);
    expect(rect).toEqual({ x: 100, y: 100, ...minSize });
  });

  it('clamps pointers outside the board', () => {
    const rect = rectFromPoints({ x: 900, y: 600 }, { x: 1500, y: 1200 }, minSize, bounds);
    expect(rect).toEqual({ x: 900, y: 600, width: 100, height: 100 });
  });

  it('shifts a minimum-size note back inside at the right edge', () => {
    const rect = rectFromPoints({ x: 990, y: 100 }, { x: 995, y: 110 }, minSize, bounds);
    expect(rect.x + rect.width).toBeLessThanOrEqual(bounds.width);
    expect(rect.width).toBe(minSize.width);
  });
});

describe('containsPoint', () => {
  const rect = { x: 10, y: 10, width: 20, height: 20 };

  it('includes the edges and excludes outside points', () => {
    expect(containsPoint(rect, { x: 10, y: 30 })).toBe(true);
    expect(containsPoint(rect, { x: 20, y: 20 })).toBe(true);
    expect(containsPoint(rect, { x: 31, y: 20 })).toBe(false);
    expect(containsPoint(rect, { x: 20, y: 9 })).toBe(false);
  });
});
