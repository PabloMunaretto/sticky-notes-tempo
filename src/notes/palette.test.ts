import { describe, expect, it } from 'vitest';
import { DEFAULT_COLOR, isNoteColor, NOTE_COLORS, PALETTE } from './palette';

describe('palette', () => {
  it('starts every note on yellow', () => {
    expect(DEFAULT_COLOR).toBe('yellow');
    expect(NOTE_COLORS).toHaveLength(6);
  });

  it('recognises only palette names', () => {
    expect(isNoteColor('pink')).toBe(true);
    expect(isNoteColor('toString')).toBe(false);
    expect(isNoteColor(PALETTE.pink)).toBe(false);
  });
});
