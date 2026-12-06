import { createSeedRepository } from './dev/seedNotes';
import { useNotes } from './useNotes';
import { createLocalStorageRepository } from './persistence/localStorageRepository';
import { Board } from './ui/Board';
import { TopBar } from './ui/TopBar';

function createRepository() {
  // `?seed=1000` swaps storage for generated notes; the branch is removed from production builds.
  const seed = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('seed')) : 0;
  return seed > 0 ? createSeedRepository(seed) : createLocalStorageRepository(window.localStorage);
}

const repository = createRepository();

export function App() {
  const { notes, dispatch, ready, saveFailed } = useNotes(repository);
  if (!ready) return null;
  return (
    <>
      <TopBar count={notes.length} saveFailed={saveFailed} />
      <Board notes={notes} dispatch={dispatch} />
    </>
  );
}
