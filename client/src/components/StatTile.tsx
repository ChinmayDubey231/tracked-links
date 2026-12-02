import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import styles from './StatTile.module.css';

/**
 * A number plus a label. `md` is the redesign tile (28px bold number, Document analytics),
 * `lg` the older Link views tile (28px number, more padding).
 */
export function StatTile({ value, label, size = 'md' }: { value: ReactNode; label: string; size?: 'md' | 'lg' }) {
  return (
    <div className={cx(styles.tile, styles[size])}>
      <span className={styles.value}>{value}</span>
      <span className={styles.label}>{label}</span>
    </div>
  );
}
