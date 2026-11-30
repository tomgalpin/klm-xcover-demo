/**
 * XCover Offers API client. Server-side only: it needs the API secret.
 * Calls never throw: each returns an {@link ApiExchange} (redacted request, response,
 * latency) that the API inspector can show safely.
 */

import { authHeaders } from './sign.ts';
import type {
  ApiExchange,
  BookingResponse,
  ConfirmOfferRequest,
  CreateOfferRequest,
  OfferResponse,
  XCoverConfig,
} from './types.ts';

type FetchFn = typeof fetch;

type CallOptions = {
  label: string;
  method: 'GET' | 'POST' | 'PATCH';
  path: string;
  body?: unknown;
  timeoutMs: number;
  idempotencyKey?: string;
  /** Extra attempts on 423 (locked) / 429 (rate limited) / 5xx gateway errors. */
  retries?: number;
  /** Also retry timeouts. Only safe for idempotent calls (confirm with an idempotency key). */
  retryTimeouts?: boolean;
  /** Statuses to treat as success besides 2xx (e.g. 409 = duplicate idempotent request). */
  okStatuses?: number[];
  fetchFn?: FetchFn;
  sleep?: (ms: number) => Promise<void>;
};

const RETRYABLE = new Set([423, 429, 502, 503, 504]);
const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Masks the API key and drops the signature so headers are safe to show in the UI. */
export function redactHeaders(headers: Record<string, string>): Record<string, string> {
  const redacted = { ...headers };
  const key = redacted['X-Api-Key'];
  if (key) redacted['X-Api-Key'] = `••••${key.slice(-4)}`;
  if (redacted.Authorization) {
    redacted.Authorization = redacted.Authorization.replace(
      /keyId="[^"]*"/,
      `keyId="${redacted['X-Api-Key'] ?? '••••'}"`,
    ).replace(/signature="[^"]*"/, 'signature="[redacted]"');
  }
  return redacted;
}

async function call<T>(config: XCoverConfig, options: CallOptions): Promise<ApiExchange<T>> {
  const { method, path, body, timeoutMs, idempotencyKey, retries = 0, okStatuses = [] } = options;
  const fetchFn = options.fetchFn ?? fetch;
  const sleep = options.sleep ?? defaultSleep;
  const url = `${config.baseUrl.replace(/\/$/, '')}${path}`;
  const started = Date.now();

  let attempts = 0;
  let shownHeaders: Record<string, string> = {};
  let lastError: string | undefined;

  while (attempts <= retries) {
    attempts += 1;
    // A fresh signature (and Date header) is required for every request, including retries.
    const headers: Record<string, string> = {
      ...(await authHeaders(config.apiKey, config.secret)),
      'Content-Type': 'application/json',
      'X-API-Error-Version': 'v2',
      ...(idempotencyKey ? { 'x-idempotency-key': idempotencyKey } : {}),
    };
    shownHeaders = redactHeaders(headers);

    try {
      const res = await fetchFn(url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await res.text();
      let parsed: unknown = text;
      try {
        parsed = text ? JSON.parse(text) : null;
      } catch {
        // Non-JSON body (e.g. gateway error page): keep the raw text.
      }

      if (RETRYABLE.has(res.status) && attempts <= retries) {
        lastError = `HTTP ${res.status}, retrying`;
        await sleep(250 * 2 ** (attempts - 1));
        continue;
      }

      const ok = res.ok || okStatuses.includes(res.status);
      return {
        label: options.label,
        request: { method, url, headers: shownHeaders, body },
        response: { status: res.status, body: parsed as T },
        ok,
        error: ok ? undefined : `HTTP ${res.status}`,
        latencyMs: Date.now() - started,
        attempts,
        source: 'live',
        timestamp: new Date(started).toISOString(),
      };
    } catch (err) {
      // Check the name, not `instanceof DOMException`: the error can come from another realm
      // (runtime polyfills, workers), where instanceof is false and a timeout would be retried.
      const isTimeout = (err as { name?: unknown } | null)?.name === 'TimeoutError';
      lastError = isTimeout ? `Timed out after ${timeoutMs}ms` : String(err);
      // Timeouts are not retried: the caller decides (e.g. checkout falls back to no offer).
      // Not retried by default: e.g. create offer gives up so checkout can continue.
      if ((isTimeout && !options.retryTimeouts) || attempts > retries) break;
      await sleep(250 * 2 ** (attempts - 1));
    }
  }

  return {
    label: options.label,
    request: { method, url, headers: shownHeaders, body },
    response: null,
    ok: false,
    error: lastError,
    latencyMs: Date.now() - started,
    attempts,
    source: 'live',
    timestamp: new Date(started).toISOString(),
  };
}

type Overrides = Pick<CallOptions, 'fetchFn' | 'sleep'> & { timeoutMs?: number };

/**
 * Creates an offer for the trip.
 * 1.5s timeout and no retries: if XCover is slow, checkout continues without insurance.
 */
export function createOffer(config: XCoverConfig, body: CreateOfferRequest, overrides: Overrides = {}) {
  return call<OfferResponse>(config, {
    label: 'Create offer',
    method: 'POST',
    path: `/partners/${encodeURIComponent(config.partnerCode)}/offers/?include_content=true&extra_fields=benefits,tax`,
    body,
    timeoutMs: 1500,
    ...overrides,
  });
}

/**
 * Confirms the chosen quotes after payment, creating the policy.
 * Safe to retry with the same `idempotencyKey`: a 409 replays the original result.
 * Retries timeouts, 423, 429 and gateway errors twice with back-off.
 */
export function confirmOffer(
  config: XCoverConfig,
  offerId: string,
  body: ConfirmOfferRequest,
  idempotencyKey: string,
  overrides: Overrides = {},
) {
  return call<BookingResponse>(config, {
    label: 'Confirm offer',
    method: 'POST',
    path: `/partners/${encodeURIComponent(config.partnerCode)}/offers/${encodeURIComponent(offerId)}/confirm/`,
    body,
    timeoutMs: 5000,
    idempotencyKey,
    retries: 2,
    okStatuses: [409],
    retryTimeouts: true,
    ...overrides,
  });
}

/** Records that the traveller declined the offer (204, no body). */
export function optOutOffer(config: XCoverConfig, offerId: string, overrides: Overrides = {}) {
  return call<null>(config, {
    label: 'Opt out',
    method: 'POST',
    path: `/partners/${encodeURIComponent(config.partnerCode)}/offers/${encodeURIComponent(offerId)}/opt_out/`,
    timeoutMs: 3000,
    retries: 1,
    ...overrides,
  });
}
