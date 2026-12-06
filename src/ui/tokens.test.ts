import { describe, expect, it } from 'vitest';
import { NOTE_COLORS, PALETTE } from '../notes/palette';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

function token(name: string): string {
  const match = new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i').exec(css);
  if (!match?.[1]) throw new Error(`token --${name} missing`);
  return match[1];
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [r = 0, g = 0, b = 0] = channels;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

describe('contrast (WCAG)', () => {
  it.each(NOTE_COLORS)('note text is readable on %s', (color) => {
    expect(contrast(token('ink'), PALETTE[color])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(NOTE_COLORS)('handle outlines are visible on %s', (color) => {
    expect(contrast(token('ink-muted'), PALETTE[color])).toBeGreaterThanOrEqual(3);
  });

  it('focus ring, trash and hint text stand out from the board', () => {
    expect(contrast(token('accent'), token('board'))).toBeGreaterThanOrEqual(3);
    expect(contrast(token('danger'), token('board'))).toBeGreaterThanOrEqual(3);
    expect(contrast(token('ink-muted'), token('surface'))).toBeGreaterThanOrEqual(4.5);
  });
});
