import type { Ref } from 'react';
import styles from './TrashZone.module.css';

interface TrashZoneProps {
  readonly active: boolean;
  readonly ref: Ref<HTMLDivElement>;
}

export function TrashZone({ active, ref }: TrashZoneProps) {
  return (
    <div ref={ref} className={styles['trash']} data-active={active}>
      Trash
    </div>
  );
}
