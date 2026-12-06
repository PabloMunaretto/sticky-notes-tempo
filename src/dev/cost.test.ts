import { describe, expect, it } from 'vitest';
import { seedNotes } from './seedNotes';
import { createLocalStorageRepository } from '../persistence/localStorageRepository';
import { notesReducer } from '../notes/reducer';

// Budgets are about 5x the expected cost so the guard catches regressions, not noise.
const ACTIONS = 10_000;
const MAX_MS_PER_ACTION = 1;
const MAX_MS_PER_SAVE = 4;

function msPerCall(calls: number, run: (index: number) => void): number {
  const start = performance.now();
  for (let index = 0; index < calls; index += 1) run(index);
  return (performance.now() - start) / calls;
}

describe('cost with 1,000 notes', () => {
  const notes = seedNotes(1000);
  const [first] = notes;
  const rect = { x: 10, y: 10, width: 120, height: 90 };

  it('applies a rect change in well under a millisecond', () => {
    if (!first) throw new Error('seed is empty');
    const mean = msPerCall(ACTIONS, () => {
      notesReducer(notes, { type: 'note/rectChanged', id: first.id, rect });
    });
    console.info(`reducer rectChanged: ${mean.toFixed(4)} ms per action`);
    expect(mean).toBeLessThan(MAX_MS_PER_ACTION);
  });

  it('serializes and stores the whole list quickly', async () => {
    const repository = createLocalStorageRepository({
      getItem: () => null,
      setItem: () => undefined,
    });
    const start = performance.now();
    const saves = 200;
    for (let index = 0; index < saves; index += 1) await repository.save(notes);
    const mean = (performance.now() - start) / saves;
    console.info(`repository save: ${mean.toFixed(4)} ms per save`);
    expect(mean).toBeLessThan(MAX_MS_PER_SAVE);
  });
});
