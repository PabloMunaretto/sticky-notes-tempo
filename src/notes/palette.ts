/** The only place note colors are defined; text color is the `--ink` token in index.css. */
export const PALETTE = {
  yellow: '#fff3a8',
  pink: '#ffd6e0',
  blue: '#cfe8ff',
  green: '#d3f2d0',
  orange: '#ffe0b8',
  lavender: '#e3dcff',
} as const;

export type NoteColor = keyof typeof PALETTE;

export const NOTE_COLORS = Object.keys(PALETTE) as readonly NoteColor[];

export const DEFAULT_COLOR: NoteColor = 'yellow';

export function isNoteColor(value: unknown): value is NoteColor {
  return typeof value === 'string' && Object.hasOwn(PALETTE, value);
}
