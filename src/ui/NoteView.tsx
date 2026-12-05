import { memo, useRef } from 'react';
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { Rect } from '../lib/interaction/geometry';
import type { Handle } from '../lib/interaction/handles';
import type { PressTarget } from '../lib/interaction/gestureMachine';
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
  readonly onPress: (event: ReactPointerEvent<HTMLElement>, target: PressTarget<NoteId>) => void;
  readonly onEdit: (id: NoteId) => void;
  readonly onCommit: (id: NoteId, text: string) => void;
}

export const NoteView = memo(function NoteView({
  note,
  preview,
  overTrash,
  editing,
  onPress,
  onEdit,
  onCommit,
}: NoteViewProps) {
  const noteRef = useRef<HTMLDivElement>(null);
  const rect = preview ?? note.rect;
  const pressHandle = (event: ReactPointerEvent<HTMLElement>, handle: Handle) => {
    onPress(event, { kind: 'handle', id: note.id, rect: note.rect, handle });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' && event.target === event.currentTarget) {
      event.preventDefault();
      onEdit(note.id);
    }
  };

  return (
    <div
      ref={noteRef}
      className={styles['note']}
      role="group"
      tabIndex={0}
      aria-label={note.text === '' ? 'Empty note' : `Note: ${note.text.slice(0, 80)}`}
      aria-description="Press Enter to edit"
      data-lifted={preview !== null}
      data-over-trash={overTrash}
      style={{ ...rectStyle(rect), zIndex: note.z }}
      onPointerDown={(event) => {
        onPress(event, { kind: 'note', id: note.id, rect: note.rect });
      }}
      onDoubleClick={() => {
        onEdit(note.id);
      }}
      onKeyDown={onKeyDown}
    >
      {editing ? (
        <NoteEditor
          text={note.text}
          onFinish={(text) => {
            onCommit(note.id, text);
          }}
          onEscape={() => {
            noteRef.current?.focus();
          }}
        />
      ) : (
        <p className={styles['text']}>{note.text}</p>
      )}
      <ResizeHandles onPress={pressHandle} />
    </div>
  );
});
