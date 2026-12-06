import { DEFAULT_COLOR } from './palette';
import type { Action, Note, NoteId, Notes } from './types';

function topZ(notes: Notes): number {
  return notes.reduce((top, note) => Math.max(top, note.z), -1);
}

function updateNote(notes: Notes, id: NoteId, change: (note: Note) => Note): Notes {
  return notes.map((note) => (note.id === id ? change(note) : note));
}

export function notesReducer(notes: Notes, action: Action): Notes {
  switch (action.type) {
    case 'notes/loaded':
      return action.notes;
    case 'note/created':
      return [
        ...notes,
        { id: action.id, rect: action.rect, text: '', color: DEFAULT_COLOR, z: topZ(notes) + 1 },
      ];
    case 'note/rectChanged':
      return updateNote(notes, action.id, (note) => ({ ...note, rect: action.rect }));
    case 'note/edited':
      // Same array when nothing changed, so closing an untouched editor does not save.
      if (notes.find((note) => note.id === action.id)?.text === action.text) return notes;
      return updateNote(notes, action.id, (note) => ({ ...note, text: action.text }));
    case 'note/recolored':
      if (notes.find((note) => note.id === action.id)?.color === action.color) return notes;
      return updateNote(notes, action.id, (note) => ({ ...note, color: action.color }));
    case 'note/raised': {
      const top = topZ(notes);
      const target = notes.find((note) => note.id === action.id);
      // Returning the same array lets React skip a render when nothing would change.
      if (!target || target.z === top) return notes;
      return updateNote(notes, action.id, (note) => ({ ...note, z: top + 1 }));
    }
    case 'note/deleted':
      return notes.filter((note) => note.id !== action.id);
    case 'note/restored':
      // Back on top: its old z may now be taken by a note created after the delete.
      return notes.some((note) => note.id === action.note.id)
        ? notes
        : [...notes, { ...action.note, z: topZ(notes) + 1 }];
  }
}
