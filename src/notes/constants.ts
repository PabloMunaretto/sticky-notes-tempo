export const MIN_NOTE_SIZE = { width: 80, height: 60 } as const;

// Pointer travel (px) before a press becomes a drag; below it the press is a click.
export const DRAG_THRESHOLD_PX = 4;

export const UNDO_TIMEOUT_MS = 5000;

// Longest note text read out in a note's accessible name.
export const LABEL_MAX_CHARS = 80;

// Color picker above a selected note: its height, and the gap kept to the note and board edge.
export const PICKER_HEIGHT = 36;
export const PICKER_GAP = 8;

// Distance of the live size label from the corner being drawn.
export const SIZE_LABEL_OFFSET = 8;
