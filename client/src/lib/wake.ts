import { api, ApiError } from './api';

/*
 * The API's free hosting plan puts it to sleep when no one has used it for a while. Until it is awake
 * again, requests either hang or fail at the host, before they reach the API.
 */

/** How long to keep trying. Waking usually takes 40 to 60 seconds, and has taken 90. */
export const WAKE_LIMIT_MS = 90_000;
/**
 * Pause between checks. The host sometimes refuses to wake the API, answering 429 or 502 at once, and its
 * edge can then answer with a browser challenge, which a fetch can't pass, for the best part of a minute.
 * Checking every 5 seconds didn't get past that when tested, so keep the checks few.
 */
export const CHECK_EVERY_MS = 20_000;
/** A request with no answer after this long is probably waiting for the API to wake. */
export const SLOW_AFTER_MS = 8_000;

const STILL_ASLEEP =
  'The server still isn’t responding. Check your internet connection, or wait a few minutes and try again.';

export interface WakeOptions {
  /** Stops waiting, for example when the visitor leaves the page. */
  signal?: AbortSignal;
  /** Called when the request looks held up by a sleeping API, so the page can say so. May be called twice. */
  onWaiting?: () => void;
}

/**
 * Sends a request and, if the API can't be reached, waits for it to wake up and sends it once more.
 * The waiting is done with GET /health, so the request itself is never sent more than twice.
 */
export async function whenAwake<T>(send: () => Promise<T>, { signal, onWaiting }: WakeOptions = {}): Promise<T> {
  const deadline = Date.now() + WAKE_LIMIT_MS;
  const slow = setTimeout(() => onWaiting?.(), SLOW_AFTER_MS);
  try {
    try {
      return await send();
    } catch (error) {
      if (!isUnreachable(error) || !navigator.onLine) throw error;
    }
    onWaiting?.();
    const awake = await waitUntilAwake(deadline, signal);
    signal?.throwIfAborted();
    if (!awake) throw new ApiError(0, STILL_ASLEEP, 'asleep');
    return await send();
  } finally {
    clearTimeout(slow);
  }
}

/**
 * True when the request failed before reaching the API. The host's own error pages carry no CORS headers,
 * so browsers report them as network errors. The API's own errors always have a code.
 */
function isUnreachable(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  return error.code === 'network' || (!error.code && [502, 503, 504].includes(error.status));
}

/** Checks /health until it answers. False when the deadline passes or the caller stops waiting. */
async function waitUntilAwake(deadline: number, signal?: AbortSignal): Promise<boolean> {
  const checks = new AbortController();
  const stop = () => checks.abort();
  if (signal?.aborted) stop();
  signal?.addEventListener('abort', stop);
  const timer = setTimeout(stop, deadline - Date.now());
  try {
    while (!checks.signal.aborted) {
      try {
        await api('/health', { auth: false, signal: checks.signal });
        return true;
      } catch {
        await pause(CHECK_EVERY_MS, checks.signal);
      }
    }
    return false;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

/** Resolves after `ms`, or as soon as the signal is aborted. */
function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal.addEventListener('abort', done);
  });
}
