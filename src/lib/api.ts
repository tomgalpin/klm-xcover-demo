/** Client-side calls to our own API routes. The app never calls XCover directly. */

import { API_ROUTES } from './api-routes';
import type { MarketId, TripId } from './booking/itinerary';
import type { Fault } from './xcover/simulate';
import type { ApiExchange, BookingResponse, OfferResponse } from './xcover/types';

// Relative URLs resolve against the dev server, on web and native. A production native
// build needs the hosted origin set in expo-router's `origin` config.
const API_BASE = '';

/**
 * How long the app waits for our own server. If it hangs, the offer is hidden (checkout
 * continues) and a confirm becomes "pending". Confirm allows for the server's own retries.
 */
export const API_TIMEOUTS = { offer: 3_000, confirm: 20_000, optOut: 5_000 };

async function post<T>(path: string, body: unknown, timeoutMs: number, signal?: AbortSignal): Promise<ApiExchange<T>> {
  // One controller for both the caller's cancel signal and our timeout.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`Request to ${path} timed out after ${timeoutMs}ms`)), timeoutMs);
  const cancel = () => controller.abort(signal?.reason);
  if (signal?.aborted) cancel();
  signal?.addEventListener('abort', cancel);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    // A crashed server can answer with an HTML page, so don't assume JSON.
    const json = await res.json().catch(() => null);
    if (!res.ok || !json) throw new Error(json?.error ?? `Request to ${path} failed (${res.status})`);
    return json.exchange as ApiExchange<T>;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

/** What to request an offer for. `simulate` injects a demo fault. */
export type OfferRequest = { marketId: MarketId; tripId: TripId; bookingReference: string; simulate?: Fault };

/** Gets the offer for this booking; `signal` cancels it. */
export function fetchOffer(request: OfferRequest, signal?: AbortSignal) {
  return post<OfferResponse>(API_ROUTES.offer, request, API_TIMEOUTS.offer, signal);
}

/** Confirms the chosen cover after payment. */
export function confirmProtection(input: {
  marketId: MarketId;
  tripId: TripId;
  bookingReference: string;
  offerId: string;
  quoteIds: string[];
  idempotencyKey: string;
  paymentReference: string;
  totalPrice: number;
  simulate?: Fault;
}) {
  return post<BookingResponse>(API_ROUTES.confirm, input, API_TIMEOUTS.confirm);
}

/** Records that the traveller declined the offer. */
export function declineProtection(offerId: string) {
  return post<null>(API_ROUTES.optOut, { offerId }, API_TIMEOUTS.optOut);
}
