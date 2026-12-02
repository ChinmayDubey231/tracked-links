import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, CopyIcon } from './Button';

type CopyState = 'idle' | 'copied' | 'failed';

/** Copies `text` to the clipboard and says so for a few seconds, also to screen readers. */
export function CopyButton({
  text,
  label = 'Copy',
  variant = 'secondary',
  icon = false,
  size,
  block,
  className,
  ariaLabel,
}: {
  text: string;
  label?: ReactNode;
  variant?: 'primary' | 'secondary' | 'dark';
  /** Show a copy icon before the label. */
  icon?: boolean;
  /** md is 44px tall, lg 48px. */
  size?: 'md' | 'lg';
  block?: boolean;
  className?: string;
  /** When the visible label alone doesn't say what is copied, e.g. "Copy link for TCS application". */
  ariaLabel?: string;
}) {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      // Clipboard blocked (insecure origin, permissions): the address stays visible to copy by hand.
      setState('failed');
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 3000);
  };

  return (
    <>
      <Button variant={variant} size={size} block={block} className={className} aria-label={ariaLabel} onClick={() => void copy()}>
        {icon && <CopyIcon />}
        {state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy failed' : label}
      </Button>
      <span className="visually-hidden" role="status">
        {state === 'copied' ? 'Link copied to the clipboard.' : state === 'failed' ? 'Copying failed. Select the address and copy it.' : ''}
      </span>
    </>
  );
}
