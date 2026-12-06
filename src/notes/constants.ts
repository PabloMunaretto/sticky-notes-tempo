export const MIN_NOTE_SIZE = { width: 80, height: 60 } as const;

// Pointer travel (px) before a press becomes a drag; below it the press is a click.
export const DRAG_THRESHOLD_PX = 4;

export const UNDO_TIMEOUT_MS = 5000;

// Longest note text read out in a note's accessible name.
export const LABEL_MAX_CHARS = 80;
