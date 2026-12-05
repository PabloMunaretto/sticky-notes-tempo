import { memo } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Rect } from '../lib/interaction/geometry';
import type { Handle } from '../lib/interaction/handles';
import type { PressTarget } from '../lib/interaction/gestureMachine';
import type { Note, NoteId } from '../notes/types';
import styles from './NoteView.module.css';
import { rectStyle } from './rectStyle';
import { ResizeHandles } from './ResizeHandles';

interface NoteViewProps {
  readonly note: Note;
  readonly preview: Rect | null;
  readonly onPress: (event: ReactPointerEvent<HTMLElement>, target: PressTarget<NoteId>) => void;
}

export const NoteView = memo(function NoteView({ note, preview, onPress }: NoteViewProps) {
  const rect = preview ?? note.rect;
  const pressHandle = (event: ReactPointerEvent<HTMLElement>, handle: Handle) => {
    onPress(event, { kind: 'handle', id: note.id, rect: note.rect, handle });
  };

  return (
    <div
      className={styles['note']}
      data-lifted={preview !== null}
      style={rectStyle(rect)}
      onPointerDown={(event) => {
        onPress(event, { kind: 'note', id: note.id, rect: note.rect });
      }}
    >
      <ResizeHandles onPress={pressHandle} />
    </div>
  );
});
