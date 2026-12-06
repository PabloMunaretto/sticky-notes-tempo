import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { HANDLE_IDS, HANDLES } from '../lib/interaction/handles';
import type { Handle } from '../lib/interaction/handles';
import styles from './ResizeHandles.module.css';

interface ResizeHandlesProps {
  readonly onPress: (event: ReactPointerEvent<HTMLElement>, handle: Handle) => void;
}

function at(low: boolean, high: boolean): string {
  if (low) return '0%';
  return high ? '100%' : '50%';
}

function placement(handle: Handle): CSSProperties {
  const spec = HANDLES[handle];
  return {
    left: at(spec.left, spec.right),
    top: at(spec.top, spec.bottom),
    cursor: spec.cursor,
  };
}

export function ResizeHandles({ onPress }: ResizeHandlesProps) {
  return HANDLE_IDS.map((handle) => (
    <div
      key={handle}
      className={styles['handle']}
      data-handle={handle}
      style={placement(handle)}
      onDoubleClick={(event) => {
        event.stopPropagation();
      }}
      onPointerDown={(event) => {
        // Handles sit inside the note: without this the press would also start a move.
        event.stopPropagation();
        onPress(event, handle);
      }}
    />
  ));
}
