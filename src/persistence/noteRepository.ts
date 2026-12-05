import type { Notes } from '../notes/types';

/** Port: the app only knows this shape, so storage can become a REST API later. */
export interface NoteRepository {
  load(): Promise<Notes>;
  save(notes: Notes): Promise<void>;
}
