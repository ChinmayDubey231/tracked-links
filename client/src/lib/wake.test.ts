import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./config', () => ({ API_URL: 'http://api.test' }));

import { api } from './api';
import { CHECK_EVERY_MS, SLOW_AFTER_MS, WAKE_LIMIT_MS, whenAwake } from './wake';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
/** What a browser reports for the host's 502 page, which has no CORS headers. */
const blocked = () => Promise.reject(new TypeError('Failed to fetch'));
const wrongPassword = () => json(401, { error: { message: 'No match.', code: 'invalid_credentials' } });

const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const calls = (path: string) => fetchMock.mock.calls.filter(([url]) => url === `http://api.test${path}`).length;

/** Answers each path from its list, repeating the last answer. */
function answer(replies: Record<string, Array<() => Response | Promise<Response>>>) {
  fetchMock.mockImplementation(async (url) => {
    const queue = replies[url.replace('http://api.test', '')]!;
    return (queue.length > 1 ? queue.shift()! : queue[0]!)();
  });
}

const login = (options?: Parameters<typeof whenAwake>[1]) =>
  whenAwake(() => api<{ token: string }>('/auth/login', { method: 'POST', body: {}, auth: false, signal: options?.signal }), options);

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('navigator', { onLine: true });
});

afterEach(() => {
  expect(vi.getTimerCount()).toBe(0);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('whenAwake', () => {
  it('sends once when the API is awake', async () => {
    answer({ '/auth/login': [() => json(200, { token: 't' })] });
    const onWaiting = vi.fn();
    await expect(login({ onWaiting })).resolves.toEqual({ token: 't' });
    expect(onWaiting).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('waits for a sleeping API, then sends once more', async () => {
    answer({
      '/auth/login': [blocked, () => json(200, { token: 't' })],
      '/health': [blocked, () => new Response('<h1>502</h1>', { status: 502 }), () => json(200, { ok: true })],
    });
    const onWaiting = vi.fn();
    const result = login({ onWaiting });
    await vi.advanceTimersByTimeAsync(0);
    expect(onWaiting).toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2 * CHECK_EVERY_MS);
    await expect(result).resolves.toEqual({ token: 't' });
    expect(calls('/health')).toBe(3);
    expect(calls('/auth/login')).toBe(2);
  });

  it('passes on the API’s own errors without waiting', async () => {
    answer({ '/auth/login': [wrongPassword] });
    await expect(login()).rejects.toMatchObject({ status: 401, code: 'invalid_credentials' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not wait out the API’s own rate limit', async () => {
    answer({ '/auth/login': [() => json(429, { error: { message: 'Too many attempts.', code: 'rate_limited' } })] });
    await expect(login()).rejects.toMatchObject({ status: 429, code: 'rate_limited' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reports a wrong password once the API is awake', async () => {
    answer({ '/auth/login': [blocked, wrongPassword], '/health': [() => json(200, { ok: true })] });
    await expect(login()).rejects.toMatchObject({ code: 'invalid_credentials' });
  });

  it('gives up after the second try instead of looping', async () => {
    answer({ '/auth/login': [blocked], '/health': [() => json(200, { ok: true })] });
    await expect(login()).rejects.toMatchObject({ code: 'network' });
    expect(calls('/auth/login')).toBe(2);
  });

  it('gives up at the time limit, even when a check hangs', async () => {
    fetchMock.mockImplementation((url, init) =>
      url.endsWith('/health')
        ? new Promise((_, reject) =>
            init.signal!.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError'))),
          )
        : blocked(),
    );
    const result = expect(login()).rejects.toMatchObject({ code: 'asleep' });
    await vi.advanceTimersByTimeAsync(WAKE_LIMIT_MS);
    await result;
    expect(calls('/auth/login')).toBe(1);
  });

  it('asks a host that keeps refusing only a handful of times', async () => {
    answer({ '/auth/login': [blocked], '/health': [blocked] });
    const result = expect(login()).rejects.toMatchObject({ code: 'asleep' });
    await vi.advanceTimersByTimeAsync(WAKE_LIMIT_MS);
    await result;
    expect(calls('/health')).toBe(5);
    expect(calls('/auth/login')).toBe(1);
  });

  it('fails straight away when the device is offline', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    answer({ '/auth/login': [blocked] });
    await expect(login()).rejects.toMatchObject({ code: 'network' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('never sends the request again after the visitor leaves', async () => {
    answer({ '/auth/login': [blocked], '/health': [blocked] });
    const controller = new AbortController();
    const result = expect(login({ signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' });
    await vi.advanceTimersByTimeAsync(CHECK_EVERY_MS);
    controller.abort();
    await result;
    await vi.advanceTimersByTimeAsync(WAKE_LIMIT_MS);
    expect(calls('/auth/login')).toBe(1);
  });

  it('says it is waiting when the host holds the request instead of refusing it', async () => {
    fetchMock.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve(json(200, { token: 't' })), 37_000)),
    );
    const onWaiting = vi.fn();
    const result = login({ onWaiting });
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS - 1);
    expect(onWaiting).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(onWaiting).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(37_000);
    await expect(result).resolves.toEqual({ token: 't' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
