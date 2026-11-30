/**
 * Small shared state across screens: the current PNR, the API call log (for the inspector)
 * and the last checkout result (for the confirmation screen).
 */

import { useSyncExternalStore } from 'react';

import { newBookingReference, type MarketId, type TripId } from './booking/itinerary';
import type { ApiExchange, BookingResponse } from './xcover/types';

/** The outcome of a checkout, shown on the confirmation screen. */
export type CheckoutResult = {
  marketId: MarketId;
  tripId: TripId;
  bookingReference: string;
  paymentReference: string;
  fareTotal: number;
  protection:
    | { status: 'confirmed'; productTitle: string; price: number; booking: BookingResponse }
    | { status: 'declined' }
    | { status: 'failed'; productTitle: string; price: number; reason: string }
    | { status: 'pending'; productTitle: string; price: number }
    | { status: 'unavailable' };
  /** Presenter note when an XCover error changed the outcome (see `demo-note.ts`). */
  demoNote?: string;
};

type State = {
  /**
   * PNR for the current booking; a new booking (new PNR) starts after each checkout.
   * Null until the client creates one: generating it during server rendering would make
   * the server and client HTML differ (hydration mismatch).
   */
  bookingReference: string | null;
  exchanges: ApiExchange[];
  result: CheckoutResult | null;
};

let state: State = { bookingReference: null, exchanges: [], result: null };
const listeners = new Set<() => void>();

function setState(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

/** Actions that update the shared checkout state. */
export const checkoutStore = {
  logExchange(exchange: ApiExchange) {
    setState({ exchanges: [exchange, ...state.exchanges] });
  },
  setResult(result: CheckoutResult) {
    setState({ result });
  },
  /** Starts a new booking with a fresh PNR (XCover allows one policy per PNR). */
  reset() {
    setState({ result: null, bookingReference: newBookingReference() });
  },
  /** Back to the initial state of a fresh app session (no booking, empty call log). */
  resetSession() {
    setState({ bookingReference: null, exchanges: [], result: null });
  },
};

/** React hook: the current checkout state; re-renders when it changes. */
export function useCheckoutState(): State {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => state,
  );
}
