/** Client-side calls to our own API routes. The app never calls XCover directly. */

import type { MarketId } from './booking/itinerary';
import type { Fault } from './xcover/simulate';
import type { ApiExchange, BookingResponse, OfferResponse } from './xcover/types';

// Relative URLs resolve against the dev server, on web and native. A production native
// build needs the hosted origin set in expo-router's `origin` config.
const API_BASE = '';

async function post<T>(path: string, body: unknown, signal?: AbortSignal): Promise<ApiExchange<T>> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  // A crashed server can answer with an HTML page, so don't assume JSON.
  const json = await res.json().catch(() => null);
  if (!res.ok || !json) throw new Error(json?.error ?? `Request to ${path} failed (${res.status})`);
  return json.exchange as ApiExchange<T>;
}

/** Gets the offer for this booking; `simulate` injects a demo fault, `signal` cancels it. */
export function fetchOffer(marketId: MarketId, bookingReference: string, simulate?: Fault, signal?: AbortSignal) {
  return post<OfferResponse>('/api/offer', { marketId, bookingReference, simulate }, signal);
}

/** Confirms the chosen cover after payment. */
export function confirmProtection(input: {
  marketId: MarketId;
  bookingReference: string;
  offerId: string;
  quoteIds: string[];
  idempotencyKey: string;
  paymentReference: string;
  totalPrice: number;
  simulate?: Fault;
}) {
  return post<BookingResponse>('/api/confirm', input);
}

/** Records that the traveller declined the offer. */
export function declineProtection(offerId: string) {
  return post<null>('/api/opt-out', { offerId });
}
