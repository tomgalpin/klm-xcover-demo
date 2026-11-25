// Demo-only fault injection. Faults are injected at the fetch layer underneath the real
// XCover client, so the timeout, retry and fallback code that runs is the production path.
// Exchanges produced this way are tagged `simulated` and labelled in the UI.

export type Fault = 'offer-timeout' | 'offer-down' | 'confirm-down';

export const FAULTS: Fault[] = ['offer-timeout', 'offer-down', 'confirm-down'];

export function isFault(value: unknown): value is Fault {
  return typeof value === 'string' && (FAULTS as string[]).includes(value);
}

/** A fetch that never answers: only the client's own timeout ends the request. */
const hangingFetch = ((_url: string, init?: RequestInit) =>
  new Promise((_resolve, reject) => {
    const signal = init?.signal;
    if (signal?.aborted) reject(signal.reason);
    signal?.addEventListener('abort', () => reject(signal.reason));
  })) as typeof fetch;

/** A fetch that always answers 503, as XCover would during an outage. */
const unavailableFetch = (async () =>
  new Response(JSON.stringify({ type: 'service_unavailable', message: 'Simulated XCover outage (demo)' }), {
    status: 503,
    headers: { 'Content-Type': 'application/json' },
  })) as typeof fetch;

export function faultFetch(fault: Fault): typeof fetch {
  return fault === 'offer-timeout' ? hangingFetch : unavailableFetch;
}
