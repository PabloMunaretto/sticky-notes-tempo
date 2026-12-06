import { useEffect, useReducer, useRef, useState } from 'react';
import type { NoteRepository } from './persistence/noteRepository';
import { notesReducer } from './notes/reducer';
import type { Notes } from './notes/types';

export function useNotes(repository: NoteRepository) {
  const [notes, dispatch] = useReducer(notesReducer, []);
  const [ready, setReady] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const loadedRef = useRef<Notes | null>(null);

  useEffect(() => {
    let cancelled = false;
    const finish = (loaded: Notes) => {
      if (cancelled) return;
      loadedRef.current = loaded;
      dispatch({ type: 'notes/loaded', notes: loaded });
      setReady(true);
    };
    repository.load().then(finish, (error: unknown) => {
      console.error('Could not load notes', error);
      finish([]);
    });
    return () => {
      cancelled = true;
    };
  }, [repository]);

  useEffect(() => {
    // Skip until the user changes something: saving right after load could overwrite
    // stored data this build could not read with an empty list.
    if (!ready || notes === loadedRef.current) return;
    repository.save(notes).then(
      () => {
        setSaveFailed(false);
      },
      (error: unknown) => {
        console.error('Could not save notes', error);
        setSaveFailed(true);
      },
    );
  }, [repository, notes, ready]);

  return { notes, dispatch, ready, saveFailed };
}
