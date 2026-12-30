import { useEffect, useState } from 'react';

export interface ResilientFetchOptions {
  /** Cache TTL in milliseconds (0 disables caching). */
  cacheTtlMs?: number;
  /** Maximum retries on HTTP 429 / 503 or transient network failure. */
  maxRetries?: number;
  /** Base delay for exponential backoff in milliseconds. */
  baseDelayMs?: number;
  /** Request timeout in milliseconds. */
  timeoutMs?: number;
  /** Optional abort signal. */
  signal?: AbortSignal;
}

export class RateLimitError extends Error {
  readonly status: number;
  readonly retryAfterMs: number | null;

  constructor(message: string, status = 429, retryAfterMs: number | null = null) {
    super(message);
    this.name = 'RateLimitError';
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<unknown>>();
const imageStatusCache = new Map<string, 'ok' | 'failed'>();

const MAX_RETRY_DELAY_MS = 10_000;

function parseRetryAfterMs(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, MAX_RETRY_DELAY_MS);
  }
  const dateMs = Date.parse(headerValue);
  if (!Number.isNaN(dateMs)) {
    return Math.min(Math.max(0, dateMs - Date.now()), MAX_RETRY_DELAY_MS);
  }
  return null;
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
      return;
    }
    const id = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(id);
      reject(signal?.reason ?? new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function backoffDelay(attempt: number, baseDelayMs: number, retryAfterMs: number | null): number {
  if (retryAfterMs !== null) return Math.min(retryAfterMs, MAX_RETRY_DELAY_MS);
  const exp = baseDelayMs * Math.pow(2, attempt);
  const jitter = Math.floor(Math.random() * 200);
  return Math.min(exp + jitter, MAX_RETRY_DELAY_MS);
}

/**
 * Fetches JSON with in-memory TTL caching, in-flight deduplication,
 * HTTP 429 handling, and finite exponential backoff. Never retries indefinitely.
 */
export async function resilientFetchJson<T>(
  url: string,
  options: ResilientFetchOptions = {},
): Promise<T> {
  const {
    cacheTtlMs = 60_000,
    maxRetries = 3,
    baseDelayMs = 600,
    timeoutMs = 10_000,
    signal,
  } = options;

  const now = Date.now();
  if (cacheTtlMs > 0) {
    const cached = responseCache.get(url);
    if (cached && cached.expiresAt > now) {
      return cached.data as T;
    }
  }

  const existing = inFlightRequests.get(url);
  if (existing) {
    return existing as Promise<T>;
  }

  const run = (async (): Promise<T> => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
      const onExternalAbort = () => controller.abort();
      signal?.addEventListener('abort', onExternalAbort, { once: true });

      try {
        const res = await fetch(url, { signal: controller.signal });
        if (res.status === 429 || res.status === 503) {
          const retryAfterMs = parseRetryAfterMs(res.headers.get('Retry-After'));
          const bodyText = await res.text().catch(() => '');
          const isRateLimit = res.status === 429 || /rate\s*exceeded|too\s*many/i.test(bodyText);

          if (attempt < maxRetries) {
            await delay(backoffDelay(attempt, baseDelayMs, retryAfterMs), signal);
            continue;
          }

          if (isRateLimit) {
            throw new RateLimitError(
              'Rate limit exceeded. Please wait a moment and try again.',
              res.status,
              retryAfterMs,
            );
          }
          throw new Error(`Service temporarily unavailable (HTTP ${res.status}).`);
        }

        if (!res.ok) {
          throw new Error(`Request failed (HTTP ${res.status}).`);
        }

        const data = (await res.json()) as T;
        if (cacheTtlMs > 0) {
          responseCache.set(url, { data, expiresAt: Date.now() + cacheTtlMs });
        }
        return data;
      } catch (err) {
        lastError = err;
        if (err instanceof RateLimitError || (err instanceof DOMException && err.name === 'AbortError' && signal?.aborted)) {
          throw err;
        }
        if (attempt < maxRetries) {
          await delay(backoffDelay(attempt, baseDelayMs, null), signal);
          continue;
        }
      } finally {
        window.clearTimeout(timeoutId);
        signal?.removeEventListener('abort', onExternalAbort);
      }
    }
    throw lastError instanceof Error ? lastError : new Error('Request failed after retries.');
  })();

  inFlightRequests.set(url, run);
  try {
    return await run;
  } finally {
    inFlightRequests.delete(url);
  }
}

export type ImageLoadResult = 'loaded' | 'rate_limited_or_failed';

/**
 * Loads a campus reference image with session caching and finite exponential
 * backoff (max 2 retries). Prevents retry loops when a preview host returns 429.
 */
export async function preloadImageWithBackoff(
  src: string,
  options: { maxRetries?: number; baseDelayMs?: number; signal?: AbortSignal } = {},
): Promise<ImageLoadResult> {
  const cached = imageStatusCache.get(src);
  if (cached === 'ok') return 'loaded';
  if (cached === 'failed') return 'rate_limited_or_failed';

  const { maxRetries = 2, baseDelayMs = 500, signal } = options;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (signal?.aborted) return 'rate_limited_or_failed';
    const loaded = await new Promise<boolean>((resolve) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      const cleanup = () => {
        img.onload = null;
        img.onerror = null;
      };
      const targetUrl = attempt === 0 ? src : `${src}${src.includes('?') ? '&' : '?'}r=${attempt}`;
      img.onload = () => {
        cleanup();
        resolve(true);
      };
      img.onerror = () => {
        cleanup();
        resolve(false);
      };
      img.src = targetUrl;
    });

    if (loaded) {
      imageStatusCache.set(src, 'ok');
      return 'loaded';
    }

    if (attempt < maxRetries) {
      try {
        await delay(backoffDelay(attempt, baseDelayMs, null), signal);
      } catch {
        return 'rate_limited_or_failed';
      }
    }
  }

  // Remember failure briefly so rapid building switching doesn't spam requests
  imageStatusCache.set(src, 'failed');
  window.setTimeout(() => {
    if (imageStatusCache.get(src) === 'failed') {
      imageStatusCache.delete(src);
    }
  }, 60_000);
  return 'rate_limited_or_failed';
}

/** Lightweight debounce hook for search and interactive inputs. */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(id);
  }, [value, delayMs]);

  return debounced;
}
