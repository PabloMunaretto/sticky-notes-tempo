import type { Rect } from '../lib/interaction/geometry';
import type { NoteColor } from './palette';

export type NoteId = string & { readonly __brand: 'NoteId' };

export function toNoteId(value: string): NoteId {
  return value as NoteId;
}

export interface Note {
  readonly id: NoteId;
  readonly rect: Rect;
  readonly text: string;
  readonly color: NoteColor;
  readonly z: number;
}

export type Notes = readonly Note[];

export type Action =
  | { readonly type: 'note/created'; readonly id: NoteId; readonly rect: Rect }
  | { readonly type: 'note/rectChanged'; readonly id: NoteId; readonly rect: Rect }
  | { readonly type: 'note/edited'; readonly id: NoteId; readonly text: string }
  | { readonly type: 'note/recolored'; readonly id: NoteId; readonly color: NoteColor }
  | { readonly type: 'note/raised'; readonly id: NoteId }
  | { readonly type: 'note/deleted'; readonly id: NoteId }
  | { readonly type: 'note/restored'; readonly note: Note }
  | { readonly type: 'notes/loaded'; readonly notes: Notes };
