import { useId, useState, type ComponentProps } from 'react';
import styles from './Field.module.css';
import { TextField } from './TextField';

type PasswordFieldProps = Omit<ComponentProps<typeof TextField>, 'type' | 'action'>;

/**
 * A password input with a Show / Hide button inside it. The button is a toggle (aria-pressed)
 * that controls the input; screen readers hear "Show password" or "Hide password".
 */
export function PasswordField({ id, ...rest }: PasswordFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [shown, setShown] = useState(false);

  return (
    <TextField
      {...rest}
      id={inputId}
      type={shown ? 'text' : 'password'}
      spellCheck={false}
      autoCapitalize="none"
      action={
        <button
          type="button"
          className={styles.inlineButton}
          aria-pressed={shown}
          aria-controls={inputId}
          onClick={() => setShown((value) => !value)}
        >
          {shown ? 'Hide' : 'Show'}
          <span className="visually-hidden"> password</span>
        </button>
      }
    />
  );
}
