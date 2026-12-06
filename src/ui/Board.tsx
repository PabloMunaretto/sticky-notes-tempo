import { useCallback, useRef, useState } from 'react';
import type { CSSProperties, Dispatch, PointerEvent as ReactPointerEvent } from 'react';
import type { Rect } from '../lib/interaction/geometry';
import type { Gesture, PressTarget } from '../lib/interaction/gestureMachine';
import { useGesture } from '../lib/interaction/useGesture';
import {
  DRAG_THRESHOLD_PX,
  MIN_NOTE_SIZE,
  PICKER_GAP,
  PICKER_HEIGHT,
  SIZE_LABEL_OFFSET,
} from '../notes/constants';
import { toNoteId } from '../notes/types';
import type { NoteColor } from '../notes/palette';
import type { Action, Note, NoteId, Notes } from '../notes/types';
import styles from './Board.module.css';
import { ColorPicker } from './ColorPicker';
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

// Keeps the picker inside the board: below the note when there is no room above.
function pickerPosition(rect: Rect): CSSProperties {
  const above = rect.y - PICKER_HEIGHT - PICKER_GAP;
  return { left: rect.x, top: above >= PICKER_GAP ? above : rect.y + rect.height + PICKER_GAP };
}

export function Board({ notes, dispatch }: BoardProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const trashRef = useRef<HTMLDivElement>(null);
  const [editingId, setEditingId] = useState<NoteId | null>(null);
  const [selectedId, setSelectedId] = useState<NoteId | null>(null);
  // Only notes drawn in this session get the spawn animation, not the ones loaded from storage.
  const [freshId, setFreshId] = useState<NoteId | null>(null);
  // Shortcut: one undo slot; a second delete replaces the first. Upgrade: keep a stack.
  const [lastDeleted, setLastDeleted] = useState<Note | null>(null);

  const deleteNote = useCallback(
    (note: Note | undefined) => {
      if (!note) return;
      setLastDeleted(note);
      setSelectedId((current) => (current === note.id ? null : current));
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
          setFreshId(id);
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
      // Right clicks and second pointers start no gesture, so they must not raise.
      if (press(event, target) && target.kind !== 'board') {
        dispatch({ type: 'note/raised', id: target.id });
        setSelectedId(target.id);
      }
    },
    [dispatch, press],
  );
  const selectNote = useCallback((id: NoteId) => {
    setSelectedId(id);
  }, []);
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
  const recolor = useCallback(
    (color: NoteColor) => {
      if (selectedId) dispatch({ type: 'note/recolored', id: selectedId, color });
    },
    [dispatch, selectedId],
  );
  const dismissUndo = useCallback(() => {
    setLastDeleted(null);
  }, []);

  const picked = notes.find((note) => note.id === selectedId);
  const sizing =
    gesture.kind === 'creating' || gesture.kind === 'resizing' ? gesture.preview : null;

  return (
    <div data-testid="board" className={styles['board']}>
      <div
        ref={boardRef}
        className={styles['layer']}
        onPointerDown={(event) => {
          // Presses on notes bubble up here; only the empty board starts a draw.
          if (event.target === event.currentTarget) {
            press(event, { kind: 'board' });
            setSelectedId(null);
          }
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
              selected={selectedId === note.id}
              fresh={freshId === note.id}
              onPress={pressNote}
              onSelect={selectNote}
              onEdit={startEditing}
              onCommit={commitText}
              onDelete={deleteNote}
            />
          );
        })}
        {gesture.kind === 'creating' && (
          <div className={styles['draft']} style={rectStyle(gesture.preview)} />
        )}
        {sizing && (
          <div
            className={styles['size']}
            style={{
              transform: `translate(${String(sizing.x + sizing.width + SIZE_LABEL_OFFSET)}px, ${String(sizing.y + sizing.height + SIZE_LABEL_OFFSET)}px)`,
            }}
          >
            {Math.round(sizing.width)} x {Math.round(sizing.height)}
          </div>
        )}
      </div>
      {notes.length === 0 && gesture.kind !== 'creating' && (
        <p className={styles['empty']}>Drag anywhere on the board to create your first note</p>
      )}
      {picked && gesture.kind === 'idle' && editingId !== picked.id && (
        <ColorPicker value={picked.color} style={pickerPosition(picked.rect)} onPick={recolor} />
      )}
      {(gesture.kind === 'dragging' || gesture.kind === 'creating') && (
        <div className={styles['shield']} data-cursor={gesture.kind} />
      )}
      <TrashZone ref={trashRef} active={gesture.kind === 'dragging' && gesture.overTrash} />
      <div role="status">
        {lastDeleted && <UndoToast key={lastDeleted.id} onUndo={undo} onExpire={dismissUndo} />}
      </div>
    </div>
  );
}
