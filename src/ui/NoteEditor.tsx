import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import styles from './NoteEditor.module.css';

interface NoteEditorProps {
  readonly text: string;
  readonly onFinish: (text: string) => void;
  readonly onEscape: () => void;
}

export function NoteEditor({ text, onFinish, onEscape }: NoteEditorProps) {
  // The draft stays local so typing does not re-render the board or rewrite storage.
  const [draft, setDraft] = useState(text);

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape') {
      // Moving focus back to the note blurs the editor, which commits the draft.
      onEscape();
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
        onFinish(draft);
      }}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        // Text selection inside the editor must not start a drag.
        event.stopPropagation();
      }}
    />
  );
}
