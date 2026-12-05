import { useNotes } from './notes/useNotes';
import { createLocalStorageRepository } from './persistence/localStorageRepository';
import { Board } from './ui/Board';

const repository = createLocalStorageRepository(window.localStorage);

export function App() {
  const { notes, dispatch, ready } = useNotes(repository);
  return ready ? <Board notes={notes} dispatch={dispatch} /> : null;
}
