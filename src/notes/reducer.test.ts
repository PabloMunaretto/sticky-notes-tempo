import { describe, expect, it } from 'vitest';
import { notesReducer } from './reducer';
import { toNoteId } from './types';
import type { Note, Notes } from './types';

const a = toNoteId('a');
const b = toNoteId('b');
const c = toNoteId('c');
const rect = { x: 10, y: 20, width: 100, height: 80 };

function freeze(notes: Notes): Notes {
  return Object.freeze(
    notes.map((note) => Object.freeze({ ...note, rect: Object.freeze({ ...note.rect }) })),
  );
}

function withTwoNotes(): Notes {
  const first = notesReducer([], { type: 'note/created', id: a, rect });
  return freeze(notesReducer(first, { type: 'note/created', id: b, rect }));
}

function find(notes: Notes, id: Note['id']): Note {
  const note = notes.find((candidate) => candidate.id === id);
  if (!note) throw new Error(`note ${id} missing`);
  return note;
}

describe('notesReducer', () => {
  it('starts every note yellow and recolors one note', () => {
    const notes = withTwoNotes();
    expect(find(notes, a).color).toBe('yellow');
    const next = notesReducer(notes, { type: 'note/recolored', id: a, color: 'pink' });
    expect(find(next, a).color).toBe('pink');
    expect(find(next, b).color).toBe('yellow');
    expect(notesReducer(next, { type: 'note/recolored', id: a, color: 'pink' })).toBe(next);
  });

  it('creates notes on top of each other, with empty text', () => {
    const notes = withTwoNotes();
    expect(notes.map((note) => [note.id, note.z, note.text])).toEqual([
      [a, 0, ''],
      [b, 1, ''],
    ]);
  });

  it('replaces the rectangle of one note only', () => {
    const notes = withTwoNotes();
    const next = notesReducer(notes, {
      type: 'note/rectChanged',
      id: a,
      rect: { x: 0, y: 0, width: 90, height: 70 },
    });
    expect(find(next, a).rect).toEqual({ x: 0, y: 0, width: 90, height: 70 });
    expect(find(next, b)).toBe(find(notes, b));
  });

  it('edits the text of one note only', () => {
    const notes = withTwoNotes();
    const next = notesReducer(notes, { type: 'note/edited', id: b, text: 'hello' });
    expect(find(next, b).text).toBe('hello');
    expect(find(next, a)).toBe(find(notes, a));
  });

  it('raises a note above all others and keeps its other fields', () => {
    const notes = withTwoNotes();
    const next = notesReducer(notes, { type: 'note/raised', id: a });
    expect(find(next, a)).toEqual({ ...find(notes, a), z: 2 });
    expect(find(next, b)).toBe(find(notes, b));
  });

  it('keeps the same array when the note is already on top or unknown', () => {
    const notes = withTwoNotes();
    expect(notesReducer(notes, { type: 'note/raised', id: b })).toBe(notes);
    expect(notesReducer(notes, { type: 'note/raised', id: toNoteId('missing') })).toBe(notes);
  });

  it('deletes a note, then restores it on top with its other fields intact', () => {
    const notes = withTwoNotes();
    const afterDelete = notesReducer(notes, { type: 'note/deleted', id: a });
    expect(afterDelete.map((note) => note.id)).toEqual([b]);
    const restored = notesReducer(afterDelete, { type: 'note/restored', note: find(notes, a) });
    expect(find(restored, a)).toEqual({ ...find(notes, a), z: 2 });
  });

  it('never gives two notes the same z after delete, create and restore', () => {
    const afterDelete = notesReducer(withTwoNotes(), { type: 'note/deleted', id: b });
    const deleted = { ...find(withTwoNotes(), b) };
    const created = notesReducer(afterDelete, { type: 'note/created', id: c, rect });
    const restored = notesReducer(created, { type: 'note/restored', note: deleted });
    const zs = restored.map((note) => note.z);
    expect(new Set(zs).size).toBe(zs.length);
  });

  it('ignores a restore for an id that already exists', () => {
    const notes = withTwoNotes();
    expect(notesReducer(notes, { type: 'note/restored', note: find(notes, a) })).toBe(notes);
  });

  it('replaces everything on load', () => {
    const loaded = withTwoNotes();
    expect(notesReducer([], { type: 'notes/loaded', notes: loaded })).toBe(loaded);
  });

  it('keeps the same array when the text is unchanged', () => {
    const notes = withTwoNotes();
    expect(notesReducer(notes, { type: 'note/edited', id: a, text: '' })).toBe(notes);
  });
});
