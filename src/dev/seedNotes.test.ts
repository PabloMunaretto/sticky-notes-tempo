import { describe, expect, it } from 'vitest';
import { seedNotes } from './seedNotes';

describe('seedNotes', () => {
  it('creates the requested count with unique ids and increasing z', () => {
    const notes = seedNotes(1000);
    expect(notes).toHaveLength(1000);
    expect(new Set(notes.map((note) => note.id)).size).toBe(1000);
    expect(notes.at(-1)?.z).toBe(999);
  });
});
