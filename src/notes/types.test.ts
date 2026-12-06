import { describe, expect, it } from 'vitest';
import { toNoteId } from './types';
import type { NoteId } from './types';

describe('NoteId', () => {
  it('only comes from toNoteId', () => {
    const id: NoteId = toNoteId('a');
    expect(id).toBe('a');
    // @ts-expect-error a plain string is not a NoteId
    const raw: NoteId = 'a';
    expect(raw).toBe('a');
  });
});
