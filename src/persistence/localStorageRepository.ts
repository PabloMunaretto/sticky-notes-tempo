import { countStorageWrite } from '../dev/perfProbe';
import type { Notes } from '../notes/types';
import type { NoteRepository } from './noteRepository';
import { parseStoredNotes, STORAGE_VERSION } from './parseStoredNotes';

export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>;

export const STORAGE_KEY = 'sticky-notes';

export function createLocalStorageRepository(store: KeyValueStore): NoteRepository {
  return {
    // The port is async so a REST adapter can replace this one without touching callers.
    load() {
      try {
        const raw = store.getItem(STORAGE_KEY);
        return Promise.resolve(raw === null ? [] : parseStoredNotes(JSON.parse(raw)));
      } catch {
        return Promise.resolve([]);
      }
    },
    save(notes: Notes) {
      try {
        store.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, notes }));
        if (import.meta.env.DEV) countStorageWrite();
        return Promise.resolve();
      } catch (error) {
        return Promise.reject(error instanceof Error ? error : new Error('Save failed'));
      }
    },
  };
}
