// Minimal shared state across screens: the API exchange log (for the inspector)
// and the result of the last checkout (for the confirmation screen).

import { useSyncExternalStore } from 'react';

import type { MarketId } from './booking/itinerary';
import type { ApiExchange, BookingResponse } from './xcover/types';

export type CheckoutResult = {
  marketId: MarketId;
  paymentReference: string;
  fareTotal: number;
  protection:
    | { status: 'confirmed'; productTitle: string; price: number; booking: BookingResponse }
    | { status: 'declined' }
    | { status: 'failed'; productTitle: string; price: number; reason: string }
    | { status: 'unavailable' };
};

type State = { exchanges: ApiExchange[]; result: CheckoutResult | null };

let state: State = { exchanges: [], result: null };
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
  reset() {
    setState({ result: null });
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
