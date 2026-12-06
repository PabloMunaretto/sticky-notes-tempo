import type { Ref } from 'react';
import styles from './TrashZone.module.css';

interface TrashZoneProps {
  readonly active: boolean;
  readonly ref: Ref<HTMLDivElement>;
}

export function TrashZone({ active, ref }: TrashZoneProps) {
  return (
    <div ref={ref} className={styles['trash']} data-active={active}>
      <svg
        viewBox="0 0 24 24"
        width="36"
        height="36"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <g className={styles['lid']}>
          <path d="M4 7h16" />
          <path d="M9 7V5h6v2" />
        </g>
        <path d="M6 7l1 13h10l1-13" />
        <path d="M10 11v6M14 11v6" />
      </svg>
      <span>{active ? 'Drop to delete' : 'Trash'}</span>
    </div>
  );
}
