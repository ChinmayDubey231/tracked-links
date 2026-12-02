import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import styles from './Switch.module.css';

/**
 * An on/off switch: a button with role="switch" and aria-checked, its label inside.
 * While `busy`, it stays focusable and ignores clicks (aria-disabled), so focus isn't lost
 * while a change is saved.
 */
export function Switch({
  checked,
  onChange,
  busy = false,
  children,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  busy?: boolean;
  /** The visible label, which is also the switch's name. */
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-disabled={busy || undefined}
      className={cx(styles.switch, className)}
      onClick={() => {
        if (!busy) onChange(!checked);
      }}
    >
      <span className={styles.track} aria-hidden="true">
        <span className={styles.knob} />
      </span>
      {children}
    </button>
  );
}
