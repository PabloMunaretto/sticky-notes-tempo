import { DEFAULT_COLOR, NOTE_COLORS } from '../notes/palette';
import { toNoteId } from '../notes/types';
import type { Notes } from '../notes/types';
import type { NoteRepository } from '../persistence/noteRepository';

const COLUMNS = 40;
const CELL = { width: 24, height: 28 };

/** Dev-only: overlapping notes laid out in a grid, to stress rendering. */
export function seedNotes(count: number): Notes {
  return Array.from({ length: count }, (_, index) => ({
    id: toNoteId(`seed-${String(index)}`),
    rect: {
      x: (index % COLUMNS) * CELL.width,
      y: Math.floor(index / COLUMNS) * CELL.height,
      width: 90,
      height: 70,
    },
    text: `Note ${String(index)}`,
    color: NOTE_COLORS[index % NOTE_COLORS.length] ?? DEFAULT_COLOR,
    z: index,
  }));
}

export function createSeedRepository(count: number): NoteRepository {
  return {
    load: () => Promise.resolve(seedNotes(count)),
    save: () => Promise.resolve(),
  };
}
