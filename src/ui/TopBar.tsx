import styles from './TopBar.module.css';

interface TopBarProps {
  readonly count: number;
  readonly saveFailed: boolean;
}

export function TopBar({ count, saveFailed }: TopBarProps) {
  return (
    <header className={styles['bar']}>
      <h1 className={styles['title']}>Sticky notes</h1>
      <span className={styles['count']}>
        {count} {count === 1 ? 'note' : 'notes'}
      </span>
      <span className={styles['hint']}>
        Drag on the board to create · Double-click to edit · Drag to the trash to delete
      </span>
      {saveFailed ? (
        <span role="alert" className={styles['failed']}>
          Could not save changes
        </span>
      ) : (
        <span role="status" className={styles['saved']}>
          Saved
        </span>
      )}
    </header>
  );
}
