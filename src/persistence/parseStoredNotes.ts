import { toNoteId } from '../notes/types';
import type { Note, Notes } from '../notes/types';

export const STORAGE_VERSION = 1;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function parseNote(value: unknown): Note | null {
  if (!isRecord(value)) return null;
  const { id, rect, text, z } = value;
  if (typeof id !== 'string' || id === '' || typeof text !== 'string' || !isFiniteNumber(z)) {
    return null;
  }
  if (!isRecord(rect)) return null;
  const { x, y, width, height } = rect;
  if (!isFiniteNumber(x) || !isFiniteNumber(y)) return null;
  if (!isFiniteNumber(width) || !isFiniteNumber(height) || width <= 0 || height <= 0) return null;
  return { id: toNoteId(id), rect: { x, y, width, height }, text, z };
}

/** Storage is untrusted input: keep valid notes, drop the rest, never throw. */
export function parseStoredNotes(raw: unknown): Notes {
  if (!isRecord(raw) || raw['version'] !== STORAGE_VERSION || !Array.isArray(raw['notes'])) {
    return [];
  }
  const seen = new Set<string>();
  const notes: Note[] = [];
  const items: unknown[] = raw['notes'];
  for (const item of items) {
    const note = parseNote(item);
    if (note && !seen.has(note.id)) {
      seen.add(note.id);
      notes.push(note);
    }
  }
  return notes;
}
