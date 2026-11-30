/** Client-side calls to our own API routes. The app never calls XCover directly. */

import type { MarketId, TripId } from './booking/itinerary';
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

/** What to request an offer for. `simulate` injects a demo fault. */
export type OfferRequest = { marketId: MarketId; tripId: TripId; bookingReference: string; simulate?: Fault };

/** Gets the offer for this booking; `signal` cancels it. */
export function fetchOffer(request: OfferRequest, signal?: AbortSignal) {
  return post<OfferResponse>('/api/offer', request, signal);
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
  return post<BookingResponse>('/api/confirm', input);
}

/** Records that the traveller declined the offer. */
export function declineProtection(offerId: string) {
  return post<null>('/api/opt-out', { offerId });
}
