import { describe, expect, it } from 'vitest';
import { toNoteId } from '../notes/types';
import type { Note, Notes } from '../notes/types';
import { createLocalStorageRepository, STORAGE_KEY } from './localStorageRepository';
import type { KeyValueStore } from './localStorageRepository';
import { parseStoredNotes } from './parseStoredNotes';

const note: Note = {
  id: toNoteId('a'),
  rect: { x: 1, y: 2, width: 100, height: 80 },
  text: 'hi',
  color: 'pink',
  z: 0,
};

function fakeStore(initial?: string): KeyValueStore & { value: string | null } {
  const store = {
    value: initial ?? null,
    getItem: () => store.value,
    setItem: (_key: string, value: string) => {
      store.value = value;
    },
  };
  return store;
}

describe('parseStoredNotes', () => {
  it('accepts a valid payload', () => {
    expect(parseStoredNotes({ version: 2, notes: [note] })).toEqual([note]);
  });

  it('loads version 1 notes as yellow', () => {
    const legacy = { id: note.id, rect: note.rect, text: note.text, z: note.z };
    expect(parseStoredNotes({ version: 1, notes: [legacy] })).toEqual([
      { ...note, color: 'yellow' },
    ]);
  });

  it('falls back to yellow for an unknown color', () => {
    expect(parseStoredNotes({ version: 2, notes: [{ ...note, color: 'teal' }] })).toEqual([
      { ...note, color: 'yellow' },
    ]);
  });

  it('returns nothing for unknown shapes or versions', () => {
    expect(parseStoredNotes(null)).toEqual([]);
    expect(parseStoredNotes({ version: 3, notes: [note] })).toEqual([]);
    expect(parseStoredNotes({ version: 2, notes: 'x' })).toEqual([]);
  });

  it('drops invalid and duplicate notes but keeps valid ones', () => {
    const bad = { ...note, id: 'b', rect: { x: 0, y: 0, width: -1, height: 5 } };
    const noText = { id: 'c', rect: note.rect, z: 1 };
    const notes = parseStoredNotes({ version: 1, notes: [note, bad, noText, note, 7] });
    expect(notes).toEqual([note]);
  });
});

describe('localStorage repository', () => {
  it('round-trips notes', async () => {
    const repository = createLocalStorageRepository(fakeStore());
    const notes: Notes = [note];
    await repository.save(notes);
    expect(await repository.load()).toEqual(notes);
  });

  it('loads empty when nothing is stored or the JSON is corrupt', async () => {
    expect(await createLocalStorageRepository(fakeStore()).load()).toEqual([]);
    expect(await createLocalStorageRepository(fakeStore('{oops')).load()).toEqual([]);
  });

  it('rejects when the store throws', async () => {
    const full: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    await expect(createLocalStorageRepository(full).save([note])).rejects.toThrow('quota');
  });

  it('uses the documented key', async () => {
    const store = fakeStore();
    await createLocalStorageRepository(store).save([]);
    expect(store.value).toContain('"version":2');
    expect(STORAGE_KEY).toBe('sticky-notes');
  });
});
