import { cx } from '../lib/cx';
import styles from './SegmentedControl.module.css';

export interface Segment<T extends string> {
  value: T;
  label: string;
}

/**
 * A row of toggle buttons where exactly one is on, such as a date range. Each is a real button
 * with aria-pressed, inside a labelled group. track: segments in a grey track (date range).
 * outline: separate outlined buttons, the chosen one tinted (expiry presets).
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  variant = 'track',
  labelledBy,
  className,
}: {
  /** Names the group for screen readers, e.g. "Date range". Leave out when `labelledBy` points at a visible label. */
  label?: string;
  /** The id of a visible label for the group. */
  labelledBy?: string;
  variant?: 'track' | 'outline';
  options: Array<Segment<T>>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} aria-labelledby={labelledBy} className={cx(styles.group, styles[variant], className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.segment}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
