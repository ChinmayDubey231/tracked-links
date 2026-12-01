import type { ReactNode } from 'react';
import { formatPercent } from '@tracked-links/shared';
import { cx } from '../lib/cx';
import styles from './Meters.module.css';

/**
 * A 6px progress bar for a share of views (0 to 1), followed by its percentage and an optional
 * suffix such as "reached the end". The bar is decorative: the text carries the number.
 * md: 14px text (tables). sm: 12px text (phone cards).
 */
export function ReachMeter({ value, suffix, size = 'md' }: { value: number; suffix?: ReactNode; size?: 'md' | 'sm' }) {
  const fraction = Math.min(Math.max(value, 0), 1);
  return (
    <span className={cx(styles.reachMeter, size === 'sm' && styles.reachMeterSmall)}>
      <span className={styles.reachMeterTrack} aria-hidden="true">
        <span className={styles.reachMeterFill} style={{ width: `${fraction * 100}%` }} />
      </span>
      <span className={styles.reachMeterText}>
        {formatPercent(fraction)}
        {suffix && <> {suffix}</>}
      </span>
    </span>
  );
}
