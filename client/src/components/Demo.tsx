import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cx } from '../lib/cx';
import { Button } from './Button';
import styles from './Demo.module.css';

/*
 * The demo: "Try the demo" starts a private copy of a sample account (server lib/demo.ts), with no
 * sign-up. It lasts 24 hours and can't upload files; everything else works.
 */

/** The signed-in account is a demo sandbox. */
export function useIsDemo(): boolean {
  return Boolean(useAuth().user?.demoExpiresAt);
}

/** After this long the button explains the wait: the API may be waking up on Render's free plan. */
const SLOW_AFTER_MS = 6000;

/** Starts a demo and opens its documents. Shows why it failed, or why it is slow, underneath. */
export function DemoButton({
  variant = 'secondary',
  size,
  block,
  className,
  buttonClassName,
  label = 'Try the demo',
}: {
  /** The button text, such as "Try the demo, no sign-up". */
  label?: string;
  variant?: 'primary' | 'secondary';
  size?: 'md' | 'lg';
  block?: boolean;
  /** For the wrapper, which also holds the notes. */
  className?: string;
  buttonClassName?: string;
}) {
  const { startDemo } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!busy) return;
    const timer = window.setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [busy]);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      await startDemo();
      navigate('/documents');
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  };

  return (
    <span className={cx(styles.demoButton, block && styles.block, className)}>
      <Button
        variant={variant}
        size={size}
        block={block}
        loading={busy}
        className={buttonClassName}
        onClick={() => void start()}
      >
        {busy ? 'Starting the demo…' : label}
      </Button>
      {slow && (
        <span className={styles.note} role="status">
          Waking the server. The first visit after a quiet spell can take up to a minute.
        </span>
      )}
      {error && (
        <span className={styles.error} role="alert">
          {error}
        </span>
      )}
    </span>
  );
}

function timeLeft(expiresAt: string): string {
  const hours = (new Date(expiresAt).getTime() - Date.now()) / 3_600_000;
  if (hours < 1) return 'within the hour';
  const rounded = Math.ceil(hours);
  return `in ${rounded} ${rounded === 1 ? 'hour' : 'hours'}`;
}

/** Leaves the demo for the sign-up form, which is only for signed-out visitors. */
export function useSignUpFromDemo() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return () => {
    logout();
    navigate('/signup');
  };
}

/** A text link that leaves the demo for the sign-up form. A button, since it also signs out. */
export function DemoSignUpLink({ children, className }: { children: ReactNode; className?: string }) {
  const signUp = useSignUpFromDemo();
  return (
    <button type="button" className={cx(styles.signUpLink, className)} onClick={signUp}>
      {children}
    </button>
  );
}

/** The strip under the top bar on every owner screen during a demo. Phones get a one-line version. */
export function DemoBanner() {
  const { user } = useAuth();
  if (!user?.demoExpiresAt) return null;
  const deleted = `deleted ${timeLeft(user.demoExpiresAt)}`;

  return (
    <aside className={styles.banner} aria-label="Demo account">
      <div className={cx('container', styles.bannerInner)}>
        <p className={cx(styles.bannerText, styles.wide)}>
          <strong>Demo account</strong> · fictional documents, {deleted}. Open a link in a private window to see a
          visit tracked.
        </p>
        <p className={cx(styles.bannerText, styles.narrow)}>
          <strong>Demo</strong> · {deleted}
        </p>
        <DemoSignUpLink className={styles.bannerAction}>
          <span className={styles.wide}>Create your own account</span>
          <span className={styles.narrow}>Create account</span>
        </DemoSignUpLink>
      </div>
    </aside>
  );
}
