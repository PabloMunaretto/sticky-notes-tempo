import { useRef } from 'react';
import type { Dispatch } from 'react';
import { useGesture } from '../lib/interaction/useGesture';
import type { Outcome } from '../lib/interaction/gestureMachine';
import { DRAG_THRESHOLD_PX, MIN_NOTE_SIZE } from '../notes/constants';
import { toNoteId } from '../notes/types';
import type { Action, NoteId, Notes } from '../notes/types';
import styles from './Board.module.css';
import { NoteView } from './NoteView';
import { rectStyle } from './rectStyle';

interface BoardProps {
  readonly notes: Notes;
  readonly dispatch: Dispatch<Action>;
}

export function Board({ notes, dispatch }: BoardProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const { gesture, press } = useGesture<NoteId>({
    boardRef,
    minSize: MIN_NOTE_SIZE,
    threshold: DRAG_THRESHOLD_PX,
    onOutcome: (outcome: Outcome<NoteId>) => {
      switch (outcome.kind) {
        case 'created':
          dispatch({ type: 'note/created', id: toNoteId(crypto.randomUUID()), rect: outcome.rect });
          break;
        case 'moved':
        case 'resized':
          dispatch({ type: 'note/rectChanged', id: outcome.id, rect: outcome.rect });
          break;
        case 'deleted':
          break;
      }
    },
  });

  return (
    <div
      ref={boardRef}
      className={styles['board']}
      onPointerDown={(event) => {
        // Presses on notes bubble up here; only the empty board starts a draw.
        if (event.target === event.currentTarget) {
          press(event, { kind: 'board' });
        }
      }}
    >
      {notes.map((note) => (
        <NoteView
          key={note.id}
          note={note}
          preview={
            (gesture.kind === 'dragging' || gesture.kind === 'resizing') && gesture.id === note.id
              ? gesture.preview
              : null
          }
          onPress={press}
        />
      ))}
      {gesture.kind === 'creating' && (
        <div className={styles['draft']} style={rectStyle(gesture.preview)} />
      )}
    </div>
  );
}
