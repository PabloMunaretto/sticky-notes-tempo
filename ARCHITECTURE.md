# Architecture

The app is split into four layers with one-way dependencies: `ui` depends on `notes`, `persistence` and `lib/interaction`; `notes` and `lib/interaction` depend on nothing else in the app. `notes` holds the domain: a branded `NoteId`, the `Note` type and a pure reducer driven by named actions (`note/created`, `note/rectChanged`, `note/raised`, `note/deleted`, `note/restored`, ...). `lib/interaction` holds geometry, the resize-handle table and a pure gesture state machine. `persistence` defines a small async `NoteRepository` port with a versioned `localStorage` adapter that validates everything it reads. `ui` is a thin layer of React components and CSS Modules that only translates DOM events into machine events and machine outcomes into reducer actions.

Pointer interaction is the core of the design. A gesture (idle, pressing, creating, dragging, resizing) is a pure function `(state, event, config) -> { state, outcome }`, so every rule is unit-tested without a DOM: the 4 px drag threshold, clamping to the board, minimum note size, the trash hit test and cancellation. One hook, `useGesture`, binds it to the DOM: it takes pointer capture on the pressed element, listens for move, up, cancel, lost capture and Esc, and measures the board and trash once per press instead of on every move. While a drag is in progress the note position lives in ephemeral component state and is applied through a `transform` on that note only; the store is written once, on release. Pointer moves are coalesced with `requestAnimationFrame`, and `NoteView` is memoized with stable callbacks, so moving one note does not re-render the others.

Persistence and editing follow the same rule of keeping hot paths cheap. The text editor keeps its draft in local state and commits on blur or Esc, so typing never touches the board or storage. `useNotes` loads through the repository before the board renders and saves after each change, but never right after loading, so data this build cannot read is not overwritten by an empty list. Because the port is async, replacing `localStorage` with a mocked or real REST API changes one adapter and nothing else.

## Deliberate shortcuts

- One undo slot: deleting a second note within 5 seconds replaces the first. Upgrade path: keep a stack.
- Notes are saved as a whole list after each change. Upgrade path: per-note diffs against a real API.
- Deleting is pointer-only; there is no keyboard delete yet.

## Verification

- 56 unit tests cover the reducer, geometry, handles, the gesture machine and persistence (parser and repository with an injected storage fake).
- Playwright specs in `e2e/` cover create, move, resize, trash with undo, Esc cancel, edit and reload at 1024x768.
- Performance: a production build with 1,000 seeded notes was driven in desktop Chrome; the Event Timing API reported no `pointermove` event slower than 16 ms during drags. The only long frame was the initial mount of 1,000 notes (about 170 ms). This was measured with automated drags, not a full profiler session.
