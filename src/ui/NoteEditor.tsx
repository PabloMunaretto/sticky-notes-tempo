import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import styles from './NoteEditor.module.css';

interface NoteEditorProps {
  readonly text: string;
  readonly onFinish: (text: string) => void;
  readonly onLeave: () => void;
}

export function NoteEditor({ text, onFinish, onLeave }: NoteEditorProps) {
  // The draft stays local so typing does not re-render the board or rewrite storage.
  const [draft, setDraft] = useState(text);
  const discarding = useRef(false);

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Leaving moves focus back to the note; the resulting blur finishes the edit.
    if (event.key === 'Escape') {
      discarding.current = true;
      onLeave();
    } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      onLeave();
    }
  };

  return (
    <textarea
      className={styles['editor']}
      value={draft}
      aria-label="Note text"
      autoFocus
      onFocus={(event) => {
        event.currentTarget.setSelectionRange(draft.length, draft.length);
      }}
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onBlur={() => {
        onFinish(discarding.current ? text : draft);
      }}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        // Text selection inside the editor must not start a drag.
        event.stopPropagation();
      }}
    />
  );
}
