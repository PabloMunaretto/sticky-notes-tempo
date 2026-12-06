# Architecture

The app is split into four layers with one-way dependencies: `ui` depends on `notes` and `lib/interaction`; `notes` depends only on the geometry types in `lib/interaction`; `App.tsx` is the composition root that wires `persistence` into `useNotes`. `notes` holds the domain: a branded `NoteId`, the `Note` type and a pure reducer driven by named actions (`note/created`, `note/rectChanged`, `note/recolored`, `note/raised`, `note/deleted`, `note/restored`, ...); note colors are defined once in `notes/palette.ts` and text, accent and board colors once as CSS variables in `index.css`, with a unit test on their contrast. `lib/interaction` holds geometry, the resize-handle table and a pure gesture state machine. `persistence` defines a small async `NoteRepository` port with a versioned `localStorage` adapter that validates everything it reads (version 2 added colors; version 1 data still loads, as yellow). `ui` is a thin layer of React components and CSS Modules that only translates DOM events into machine events and machine outcomes into reducer actions.

Pointer interaction is the core of the design. A gesture (idle, pressing, creating, dragging, resizing) is a pure function `(state, event, config) -> { state, outcome }`, so every rule is unit-tested without a DOM: the 4 px drag threshold, clamping to the board, minimum note size, the trash hit test and cancellation. One hook, `useGesture`, binds it to the DOM: it takes pointer capture on the pressed element, listens for move, up, cancel, lost capture and Esc, and measures the board and trash once per press instead of on every move. While a drag is in progress the note position lives in ephemeral component state and is applied through a `transform` on that note only; the rect is committed once, on release (raising a note on press is a separate, cheap action). Pointer moves are coalesced with `requestAnimationFrame`, and `NoteView` is memoized with stable callbacks, so moving one note does not re-render the others.

Persistence and editing follow the same rule of keeping hot paths cheap. The text editor keeps its draft in local state and commits on blur or Ctrl/Cmd+Enter (Esc discards), so typing never touches the board or storage. `useNotes` loads through the repository before the board renders and saves after each change, but never right after loading, so unreadable data is not replaced by an empty list until the user actually changes something. Because the port is async, replacing `localStorage` with a mocked or real REST API changes one adapter and nothing else.

## Deliberate shortcuts

- One undo slot: deleting a second note within 5 seconds replaces the first. Upgrade path: keep a stack.
- Notes are saved as a whole list after each change. Upgrade path: per-note diffs against a real API.
- Notes keep absolute pixel positions, so notes saved in a larger window can sit outside a smaller board. Upgrade path: clamp on load.
- A failed save is logged and shown in the top bar, but not retried.

## Verification

- 79 unit tests cover the reducer, palette, contrast of the design tokens, geometry, handles, the gesture machine and persistence (parser and repository with an injected storage fake).
- Playwright specs in `e2e/` cover create, move, resize, trash with undo, Esc cancel (drag and resize), edges, recolor, edit, discard and reload at 1024x768.
- Cost of the two hot paths, measured in `src/dev/cost.test.ts` (Node, on the author's machine): a `note/rectChanged` reduce over 1,000 notes takes about 0.01 ms and a repository save about 0.3 ms.
- `e2e/perf.spec.ts` asserts the render, frame, long-task, storage-write and listener budgets against the probe build. It needs Chrome, so it has to be run with `pnpm e2e`.
- Performance: a production build with 1,000 seeded notes was driven in desktop Chrome; the Event Timing API reported no `pointermove` event slower than 16 ms during drags. The only long frame was the initial mount of 1,000 notes (about 170 ms). This was measured with automated drags, not a full profiler session.
