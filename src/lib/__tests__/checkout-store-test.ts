import { act, renderHook } from '@testing-library/react-native';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

import { exchange } from '@/test-utils/fixtures';

import { isBookingReference } from '../booking/itinerary';
import { checkoutStore, useCheckoutState, type CheckoutResult } from '../checkout-store';

const result: CheckoutResult = {
  marketId: 'NL',
  tripId: 'NYC',
  bookingReference: 'ABC234',
  paymentReference: 'PSP123',
  fareTotal: 1298,
  protection: { status: 'declined' },
};

beforeEach(() => checkoutStore.resetSession());

test('starts with no booking, no calls and no result (the PNR is created on the client)', async () => {
  const { result: hook } = await renderHook(() => useCheckoutState());
  expect(hook.current).toEqual({ bookingReference: null, exchanges: [], result: null });
});

test('logExchange adds the newest call first and re-renders subscribers', async () => {
  const { result: hook } = await renderHook(() => useCheckoutState());
  const first = exchange({ label: 'Create offer' });
  const second = exchange({ label: 'Confirm offer' });
  await act(() => {
    checkoutStore.logExchange(first);
    checkoutStore.logExchange(second);
  });
  expect(hook.current.exchanges).toEqual([second, first]);
});

test('setResult stores the checkout result', async () => {
  const { result: hook } = await renderHook(() => useCheckoutState());
  await act(() => checkoutStore.setResult(result));
  expect(hook.current.result).toBe(result);
});

test('reset starts a new booking with a fresh PNR, keeping the call log', async () => {
  const { result: hook } = await renderHook(() => useCheckoutState());
  const call = exchange();
  await act(() => {
    checkoutStore.logExchange(call);
    checkoutStore.setResult(result);
    checkoutStore.reset();
  });
  const first = hook.current.bookingReference;
  expect(isBookingReference(first)).toBe(true);
  expect(hook.current.result).toBeNull();
  expect(hook.current.exchanges).toEqual([call]);

  await act(() => checkoutStore.reset());
  expect(hook.current.bookingReference).not.toBe(first);
});

test('resetSession clears everything', async () => {
  const { result: hook } = await renderHook(() => useCheckoutState());
  await act(() => {
    checkoutStore.reset();
    checkoutStore.logExchange(exchange());
    checkoutStore.setResult(result);
    checkoutStore.resetSession();
  });
  expect(hook.current).toEqual({ bookingReference: null, exchanges: [], result: null });
});

test('unsubscribes on unmount', async () => {
  const { result: hook, unmount } = await renderHook(() => useCheckoutState());
  const before = hook.current;
  await unmount();
  checkoutStore.logExchange(exchange());
  expect(hook.current).toBe(before);
});

test('server rendering reads the same initial state (no PNR yet, so no hydration mismatch)', () => {
  checkoutStore.reset(); // a client-side PNR must not leak into server HTML in a fresh session
  checkoutStore.resetSession();
  function Probe() {
    const state = useCheckoutState();
    return createElement('span', null, String(state.bookingReference));
  }
  expect(renderToString(createElement(Probe))).toBe('<span>null</span>');
});
