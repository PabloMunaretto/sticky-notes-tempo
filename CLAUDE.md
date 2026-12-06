# Sticky Notes (Tempo challenge)

Single-page sticky-notes app: create, move, resize and delete notes by dragging.
React + TypeScript (strict), Vite, pnpm. Desktop only, minimum 1024x768. Latest Chrome, Edge, Firefox.

## Commands

- `pnpm dev`, `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm typecheck`
- `pnpm check` runs everything. It must pass before every commit.

## How to work (follow in this order, every stage)

1. BEFORE coding: write a plan of at most 10 lines (next section).
2. WHILE coding: implement only the plan, under the hard constraints.
3. AFTER coding: validate (last section), then commit once.
   The same rules apply twice: as constraints before coding and as checks after it.

## 1. Before coding

- State the stage goal and the requirement IDs (F1-F9, N1-N5).
- Climb this ladder for every new file or function; stop at the first rung that holds:
  1. Does a requirement need it? If not, skip it.
  2. Does this repo already have it? Reuse it.
  3. Does the standard library do it? (`crypto.randomUUID`, `structuredClone`, array methods)
  4. Does the platform do it? (`<textarea>`, CSS, `ResizeObserver`)
  5. Do `react` or `react-dom` do it? (hooks, `memo`)
  6. Can it be one line or one data-table entry?
  7. Only then write the minimum code that passes the requirement.
     Write the rung reached next to each planned file or function.
- Never skimp on: validation of untrusted data, error handling that prevents data loss, cancel behaviour (F5), accessibility baseline, anything the brief requires.
- Plan comments now: list at most two spots that need a "why" comment. Everything else gets none; fix unclear code with better names.
- Plan placement: layer and file, and the types first.

## 2. While coding: hard constraints

- Runtime dependencies: `react` and `react-dom` only. Ask before adding any dependency.
- No drag-and-drop, UI-component or state libraries. Use Pointer Events with `setPointerCapture`.
- TypeScript strict. No `any`, no `!`. `as` only in branded-type constructors and the storage parser.
- Dependency direction: ui -> notes, lib. persistence -> notes. lib and notes never import from ui or persistence.
  - `src/lib/interaction/`: generic engine (geometry, handle table, gesture state machine, `useGesture`). No imports from `notes/` or `ui/`.
  - `src/notes/`: types, constants, reducer. No React imports.
  - `src/persistence/`: async `NoteRepository` port, localStorage adapter, storage parser.
  - `src/ui/`: components. `App.tsx`, `useNotes.ts` and `main.tsx` are the composition root. ESLint (`no-restricted-imports`) enforces these directions.
- Gesture state is a discriminated union. Handle every case exhaustively (the `switch-exhaustiveness-check` lint rule enforces it).
- During a gesture update a ref or local preview and use `transform`. Write to the store once, on release. Cancel (Escape, pointercancel, lost capture) never commits.
- One definition per shared rule: clamp, minimum size, handle table. Prefer data tables to repeated switches.
- Constants live in `notes/constants.ts`. No magic numbers in components.
- Every file must serve a numbered requirement and have a consumer.

## Comments

- English. Explain why, never what. Write only the comments planned in phase 1.
- Allowed: invariants and units, browser quirks with a link, non-obvious math, performance rationale, and a deliberate shortcut with its ceiling and upgrade path.
- Not allowed: restating code, banners, commented-out code, ownerless TODOs.

## 3. After coding: validate

1. Run `pnpm check`. It must be green.
2. Ladder in reverse: for each added file or function, ask whether a higher rung would have worked. Replace or delete.
3. Comment validation: delete any comment whose removal loses nothing; confirm each planned comment exists.
4. Request a fresh-context review of the diff. Fix must-fix and should-fix findings.
5. Commit once: Conventional Commits, English, imperative, body explains why, `Refs: F#`.

## Never

- Add features outside the current stage or reformat unrelated files.
- Weaken a lint or type rule to make a check pass.
- Leave debug logging, dead code or unused exports.
