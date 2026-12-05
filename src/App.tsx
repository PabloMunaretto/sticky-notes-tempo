import { useReducer } from 'react';
import { notesReducer } from './notes/reducer';
import { Board } from './ui/Board';

export function App() {
  const [notes, dispatch] = useReducer(notesReducer, []);
  return <Board notes={notes} dispatch={dispatch} />;
}
