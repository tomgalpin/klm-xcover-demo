import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { CheckoutView } from '@/components/checkout/checkout-view';
import * as api from '@/lib/api';
import { checkoutStore, useCheckoutState } from '@/lib/checkout-store';
import { booking, exchange, liveOffer, offerExchange } from '@/test-utils/fixtures';

jest.mock('@/lib/api', () => ({
  fetchOffer: jest.fn(),
  confirmProtection: jest.fn(),
  declineProtection: jest.fn(),
}));
const mockApi = jest.mocked(api);

const PNR = 'XYZ789';
const PAYMENT = { timeout: 3000 }; // the simulated Adyen authorisation takes 700ms

/** A stand-in confirmation route that shows what the view stored. */
function StoredResult() {
  const { result } = useCheckoutState();
  return <Text>{`Stored: ${result?.bookingReference} ${result?.protection.status}`}</Text>;
}

/** Renders the view on its own (no PNR-creating route), with a confirmation route to land on. */
const renderView = () =>
  renderRouter(
    { index: () => <CheckoutView bookingReference={PNR} />, confirmation: StoredResult },
    { initialUrl: '/' },
  );

beforeEach(() => {
  checkoutStore.resetSession();
  jest.clearAllMocks();
  mockApi.fetchOffer.mockImplementation(async ({ marketId }) => offerExchange(marketId));
  mockApi.confirmProtection.mockResolvedValue(
    exchange({ label: 'Confirm offer', response: { status: 200, body: booking() } }),
  );
});

test('requests the offer for the booking reference it is given', async () => {
  await renderView();
  await screen.findByText('Travel Comprehensive');
  expect(mockApi.fetchOffer).toHaveBeenCalledWith(
    { marketId: 'NL', tripId: 'NYC', bookingReference: PNR, simulate: undefined },
    expect.any(AbortSignal),
  );
  expect(screen.getByText(`Your trip · Booking ${PNR}`)).toBeOnTheScreen();
});

test('paying with protection confirms it, stores the result and moves to the confirmation', async () => {
  await renderView();
  await userEvent.press(await screen.findByText('Travel Comprehensive'));
  await userEvent.press(screen.getByRole('button', { name: /^Pay / }));
  await waitFor(() => expect(screen).toHavePathname('/confirmation'), PAYMENT);
  expect(mockApi.confirmProtection).toHaveBeenCalledWith(
    expect.objectContaining({ bookingReference: PNR, quoteIds: [liveOffer('NL').products[0].id] }),
  );
  expect(screen.getByText(`Stored: ${PNR} confirmed`)).toBeOnTheScreen();
});
