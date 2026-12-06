# Sticky Notes

A single-page sticky-notes board built with React 19 and strict TypeScript. No stock UI components and no drag-and-drop libraries: every gesture is built on Pointer Events.

## Features

- **Create**: drag on the empty board to draw a note at that position and size (minimum 80x60).
- **Move**: drag a note. It is clamped to the board.
- **Resize**: drag any of the 8 handles that appear on hover or when a note is selected; a live size label follows the pointer.
- **Colors**: select a note and pick one of 6 colors from the swatches above it. New notes are always yellow.
- **Delete**: drag a note onto the trash zone, or focus it and press Delete. Undo from the toast or with Ctrl/Cmd+Z for 5 seconds.
- **Cancel**: Esc (or losing the pointer) aborts a drag and restores the note.
- **Bring to front**: pressing a note raises it.
- **Edit text**: a new note opens for typing; otherwise double-click, or focus a note and press Enter. Ctrl/Cmd+Enter or clicking away saves; Esc discards.
- **Persistence**: notes are saved to `localStorage` through an async repository; the top bar shows the note count and whether the last save worked.

Desktop only, minimum 1024x768. Latest Chrome, Edge and Firefox.

## Approach and assumptions

- The brief asks for create, move, resize and delete-to-trash; all four are implemented, plus text editing, bring to front, colors and `localStorage` persistence behind an async repository (the mocked-REST bonus is one adapter away). `ARCHITECTURE.md` explains the design and the deliberate shortcuts.
- The board is the whole window below the top bar; notes are positioned in pixels and clamped to it. Desktop only, minimum 1024x768.
- Deleting is a drag onto the trash zone (or the Delete key on a focused note) with a 5 second undo; one undo slot is kept.
- Colors are an addition beyond the brief: every note starts yellow and one color per note is enough.
- The unit tests and `pnpm check` run anywhere with Node. The browser tests (`pnpm e2e`) need Chrome, Edge and Firefox installed.

## Requirements

Node.js 22 or newer and pnpm 12 (`corepack enable` is enough).

## Build and run

```sh
pnpm install
pnpm dev        # development server
pnpm build      # type-check and production build into dist/
pnpm preview    # serve the production build
```

## Quality gates

```sh
pnpm check      # typecheck, lint, format, unused code, dependency policy, unit tests
pnpm test       # unit tests only
```

End-to-end tests (Playwright, 1024x768 on Chrome, Edge and Firefox) are separate because they need browsers:

```sh
pnpm exec playwright install firefox   # Chrome and Edge must be installed on the machine
pnpm e2e
```

The `perf` Playwright project runs on a build with the dev-only probe (`pnpm build:perf`) and checks render counts, frame times, long tasks, storage writes and listener leaks with 1,000 notes.

## Notes on size and speed

- Production bundle: about 228 KB JavaScript (71 KB gzipped) plus 5 KB CSS; `pnpm size` fails if it grows past the budgets (250 KB, 78 KB gzipped, 8 KB CSS).
- Runtime dependencies are only `react` and `react-dom` (enforced by `pnpm deps:check`).
- With `pnpm dev`, open `/?seed=1000` to load 1,000 overlapping notes (dev builds only). See `ARCHITECTURE.md` for measurements.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the design.
