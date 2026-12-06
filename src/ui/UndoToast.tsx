import { useEffect } from 'react';
import { UNDO_TIMEOUT_MS } from '../notes/constants';
import styles from './UndoToast.module.css';

interface UndoToastProps {
  readonly onUndo: () => void;
  readonly onExpire: () => void;
}

export function UndoToast({ onUndo, onExpire }: UndoToastProps) {
  useEffect(() => {
    const timer = setTimeout(onExpire, UNDO_TIMEOUT_MS);
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof Element && event.target.closest('input, textarea');
      if (typing || event.repeat) return;
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.code === 'KeyZ') {
        event.preventDefault();
        onUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [onUndo, onExpire]);

  return (
    <div className={styles['toast']}>
      Note deleted
      <button type="button" className={styles['undo']} onClick={onUndo}>
        Undo
      </button>
      <span
        className={styles['countdown']}
        style={{ animationDuration: `${String(UNDO_TIMEOUT_MS)}ms` }}
      />
    </div>
  );
}
