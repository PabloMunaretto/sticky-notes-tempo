import { useCallback, useRef, useState } from 'react';
import type { Dispatch, PointerEvent as ReactPointerEvent } from 'react';
import type { Gesture, PressTarget } from '../lib/interaction/gestureMachine';
import { useGesture } from '../lib/interaction/useGesture';
import { DRAG_THRESHOLD_PX, MIN_NOTE_SIZE } from '../notes/constants';
import { toNoteId } from '../notes/types';
import type { Action, Note, NoteId, Notes } from '../notes/types';
import styles from './Board.module.css';
import { NoteView } from './NoteView';
import { rectStyle } from './rectStyle';
import { TrashZone } from './TrashZone';
import { UndoToast } from './UndoToast';

interface BoardProps {
  readonly notes: Notes;
  readonly dispatch: Dispatch<Action>;
}

function activeGesture(gesture: Gesture<NoteId>, id: NoteId) {
  const isNoteGesture = gesture.kind === 'dragging' || gesture.kind === 'resizing';
  return isNoteGesture && gesture.id === id ? gesture : null;
}

export function Board({ notes, dispatch }: BoardProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const trashRef = useRef<HTMLDivElement>(null);
  const [editingId, setEditingId] = useState<NoteId | null>(null);
  // Shortcut: one undo slot; a second delete replaces the first. Upgrade: keep a stack.
  const [lastDeleted, setLastDeleted] = useState<Note | null>(null);

  const deleteNote = useCallback(
    (note: Note | undefined) => {
      if (!note) return;
      setLastDeleted(note);
      dispatch({ type: 'note/deleted', id: note.id });
    },
    [dispatch],
  );

  const { gesture, press } = useGesture<NoteId>({
    boardRef,
    trashRef,
    minSize: MIN_NOTE_SIZE,
    threshold: DRAG_THRESHOLD_PX,
    onOutcome: (outcome) => {
      switch (outcome.kind) {
        case 'created': {
          const id = toNoteId(crypto.randomUUID());
          dispatch({ type: 'note/created', id, rect: outcome.rect });
          setEditingId(id);
          break;
        }
        case 'moved':
        case 'resized':
          dispatch({ type: 'note/rectChanged', id: outcome.id, rect: outcome.rect });
          break;
        case 'deleted':
          deleteNote(notes.find((note) => note.id === outcome.id));
          break;
      }
    },
  });

  const pressNote = useCallback(
    (event: ReactPointerEvent<HTMLElement>, target: PressTarget<NoteId>) => {
      // Raise only when the press actually started a gesture (not a right click or a second pointer).
      if (press(event, target) && target.kind !== 'board') {
        dispatch({ type: 'note/raised', id: target.id });
      }
    },
    [dispatch, press],
  );
  const startEditing = useCallback((id: NoteId) => {
    setEditingId(id);
  }, []);
  const commitText = useCallback(
    (id: NoteId, text: string) => {
      setEditingId(null);
      dispatch({ type: 'note/edited', id, text });
    },
    [dispatch],
  );
  const undo = useCallback(() => {
    if (lastDeleted) dispatch({ type: 'note/restored', note: lastDeleted });
    setLastDeleted(null);
  }, [dispatch, lastDeleted]);
  const dismissUndo = useCallback(() => {
    setLastDeleted(null);
  }, []);

  return (
    <div className={styles['board']}>
      <div
        ref={boardRef}
        className={styles['layer']}
        onPointerDown={(event) => {
          // Presses on notes bubble up here; only the empty board starts a draw.
          if (event.target === event.currentTarget) press(event, { kind: 'board' });
        }}
      >
        {notes.map((note) => {
          const active = activeGesture(gesture, note.id);
          return (
            <NoteView
              key={note.id}
              note={note}
              preview={active?.preview ?? null}
              overTrash={active?.kind === 'dragging' && active.overTrash}
              editing={editingId === note.id}
              onPress={pressNote}
              onEdit={startEditing}
              onCommit={commitText}
              onDelete={deleteNote}
            />
          );
        })}
        {gesture.kind === 'creating' && (
          <div className={styles['draft']} style={rectStyle(gesture.preview)} />
        )}
      </div>
      <TrashZone ref={trashRef} active={gesture.kind === 'dragging' && gesture.overTrash} />
      <div role="status">
        {lastDeleted && <UndoToast key={lastDeleted.id} onUndo={undo} onExpire={dismissUndo} />}
      </div>
    </div>
  );
}
