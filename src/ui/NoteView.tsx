import { memo, useRef } from 'react';
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { Rect } from '../lib/interaction/geometry';
import type { Handle } from '../lib/interaction/handles';
import type { PressTarget } from '../lib/interaction/gestureMachine';
import { countRender } from '../dev/perfProbe';
import { LABEL_MAX_CHARS } from '../notes/constants';
import { PALETTE } from '../notes/palette';
import type { Note, NoteId } from '../notes/types';
import styles from './NoteView.module.css';
import { NoteEditor } from './NoteEditor';
import { rectStyle } from './rectStyle';
import { ResizeHandles } from './ResizeHandles';

interface NoteViewProps {
  readonly note: Note;
  readonly preview: Rect | null;
  readonly overTrash: boolean;
  readonly editing: boolean;
  readonly selected: boolean;
  readonly fresh: boolean;
  readonly onPress: (event: ReactPointerEvent<HTMLElement>, target: PressTarget<NoteId>) => void;
  readonly onSelect: (id: NoteId) => void;
  readonly onEdit: (id: NoteId) => void;
  readonly onCommit: (id: NoteId, text: string) => void;
  readonly onDelete: (note: Note) => void;
}

export const NoteView = memo(function NoteView({
  note,
  preview,
  overTrash,
  editing,
  selected,
  fresh,
  onPress,
  onSelect,
  onEdit,
  onCommit,
  onDelete,
}: NoteViewProps) {
  if (import.meta.env.DEV) countRender(note.id);
  const noteRef = useRef<HTMLDivElement>(null);
  const rect = preview ?? note.rect;
  const pressHandle = (event: ReactPointerEvent<HTMLElement>, handle: Handle) => {
    onPress(event, { kind: 'handle', id: note.id, rect: note.rect, handle });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      onEdit(note.id);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      onDelete(note);
    }
  };

  return (
    <div
      ref={noteRef}
      className={styles['note']}
      role="group"
      tabIndex={0}
      aria-label={note.text === '' ? 'Empty note' : `Note: ${note.text.slice(0, LABEL_MAX_CHARS)}`}
      aria-description="Press Enter to edit, Delete to remove"
      data-lifted={preview !== null}
      data-over-trash={overTrash}
      aria-current={selected}
      data-selected={selected}
      data-fresh={fresh}
      style={{ ...rectStyle(rect), zIndex: note.z, background: PALETTE[note.color] }}
      onPointerDown={(event) => {
        onPress(event, { kind: 'note', id: note.id, rect: note.rect });
      }}
      onDoubleClick={() => {
        onEdit(note.id);
      }}
      onKeyDown={onKeyDown}
      onFocus={() => {
        onSelect(note.id);
      }}
    >
      {editing ? (
        <NoteEditor
          text={note.text}
          onFinish={(text) => {
            onCommit(note.id, text);
          }}
          onLeave={() => {
            noteRef.current?.focus();
          }}
        />
      ) : (
        <p className={styles['text']}>{note.text}</p>
      )}
      {!editing && <ResizeHandles onPress={pressHandle} />}
    </div>
  );
});
