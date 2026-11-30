// Minimal shared state across screens: the API exchange log (for the inspector)
// and the result of the last checkout (for the confirmation screen).

import { useSyncExternalStore } from 'react';

import { newBookingReference, type MarketId } from './booking/itinerary';
import type { ApiExchange, BookingResponse } from './xcover/types';

export type CheckoutResult = {
  marketId: MarketId;
  bookingReference: string;
  paymentReference: string;
  fareTotal: number;
  protection:
    | { status: 'confirmed'; productTitle: string; price: number; booking: BookingResponse }
    | { status: 'declined' }
    | { status: 'failed'; productTitle: string; price: number; reason: string }
    | { status: 'unavailable' };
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
