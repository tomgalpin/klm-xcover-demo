import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import RootLayout from '@/app/_layout';
import ConfirmationScreen from '@/app/confirmation';
import CheckoutScreen from '@/app/index';
import * as api from '@/lib/api';
import { checkoutStore, type CheckoutResult } from '@/lib/checkout-store';
import { booking, exchange, offerExchange } from '@/test-utils/fixtures';

jest.mock('@/lib/api', () => ({
  fetchOffer: jest.fn(),
  confirmProtection: jest.fn(),
  declineProtection: jest.fn(),
}));
const mockApi = jest.mocked(api);

const base = {
  marketId: 'NL' as const,
  tripId: 'NYC' as const,
  bookingReference: 'ABC234',
  paymentReference: 'PSP123',
  fareTotal: 1298,
};

async function showConfirmation(protection: CheckoutResult['protection'], marketId: 'NL' | 'GB' = 'NL') {
  checkoutStore.setResult({ ...base, marketId, fareTotal: marketId === 'NL' ? 1298 : 1124, protection });
  await renderRouter(
    { _layout: RootLayout, index: CheckoutScreen, confirmation: ConfirmationScreen },
    { initialUrl: '/confirmation' },
  );
}

beforeEach(() => {
  checkoutStore.resetSession();
  jest.clearAllMocks();
  mockApi.fetchOffer.mockImplementation(async ({ marketId }) => offerExchange(marketId));
});

afterEach(() => jest.restoreAllMocks());

test('without a checkout result, says there is no booking yet', async () => {
  await renderRouter({ _layout: RootLayout, confirmation: ConfirmationScreen }, { initialUrl: '/confirmation' });
  expect(screen.getByText('No booking yet')).toBeOnTheScreen();
  expect(screen.queryByText('XCOVER SANDBOX · LIVE')).toBeNull();
});

test('shows the booking: PNR, flights, Adyen payment reference', async () => {
  await showConfirmation({ status: 'declined' });
  expect(screen.getByText('Booking confirmed')).toBeOnTheScreen();
  expect(screen.getByText('ABC234')).toBeOnTheScreen();
  expect(screen.getByText('KL641 / KL642')).toBeOnTheScreen();
  expect(screen.getByText('PSP123')).toBeOnTheScreen();
});

test('a one-way booking shows its single flight', async () => {
  checkoutStore.setResult({ ...base, tripId: 'BCN', fareTotal: 139, protection: { status: 'declined' } });
  await renderRouter({ _layout: RootLayout, confirmation: ConfirmationScreen }, { initialUrl: '/confirmation' });
  expect(screen.getByText('KL1675')).toBeOnTheScreen();
  expect(screen.getByText('€\u00a0139,00')).toBeOnTheScreen();
});

describe('a confirmed policy', () => {
  const confirmed = (overrides = {}) =>
    ({ status: 'confirmed', productTitle: 'Travel Comprehensive', price: 162.22, booking: booking(overrides) }) as const;

  test('shows the policy, premium in the market format and total including the premium', async () => {
    await showConfirmation(confirmed());
    expect(screen.getByText('✓ Your trip is protected')).toBeOnTheScreen();
    expect(screen.getByText('Travel Comprehensive')).toBeOnTheScreen();
    expect(screen.getByText('WFW2V-82ZZK-INS')).toBeOnTheScreen();
    expect(screen.getByText('CONFIRMED')).toBeOnTheScreen();
    expect(screen.getByText('€ 162,22')).toBeOnTheScreen();
    expect(screen.getByText('€ 1.460,22')).toBeOnTheScreen();
    expect(screen.getByText('XCover sends the policy documents to sanne.devries@example.com.')).toBeOnTheScreen();
  });

  test('uses the UK format for a UK booking', async () => {
    await showConfirmation({ ...confirmed({ total_price: 165.41, currency: 'GBP' }), price: 165.41 }, 'GB');
    expect(screen.getByText('£165.41')).toBeOnTheScreen();
    expect(screen.getByText('£1,289.41')).toBeOnTheScreen();
  });

  test('opens the policy wording, the certificate and the claims form from XCover\'s links', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await showConfirmation(confirmed());
    await userEvent.press(screen.getByText('Policy wording (PDS)'));
    await userEvent.press(screen.getByText('Certificate of insurance'));
    await userEvent.press(screen.getByText('Make a claim →'));
    expect(openURL.mock.calls).toEqual([
      ['https://xcover-staging.com/nl/pds/WFW2V-82ZZK-INS'],
      ['https://xcover-staging.com/coi/WFW2V-82ZZK-INS'],
      ['https://xcover-staging.com/nl/account/claims/fnol?bookingID=WFW2V-82ZZK-INS&security_token=test'],
    ]);
  });

  test('falls back to the shown price when XCover omits total_price', async () => {
    await showConfirmation(confirmed({ total_price: undefined as unknown as number }));
    expect(screen.getByText('€\u00a0162,22')).toBeOnTheScreen();
  });

  test('hides links XCover did not return', async () => {
    await showConfirmation(confirmed({ pds_url: undefined, coi: undefined, fnol_link: undefined }));
    expect(screen.queryByText('Policy wording (PDS)')).toBeNull();
    expect(screen.queryByText('Certificate of insurance')).toBeNull();
    expect(screen.queryByText('Make a claim →')).toBeNull();
  });
});

test('a failed policy explains the flights are booked and nothing was charged for cover', async () => {
  await showConfirmation({ status: 'failed', productTitle: 'Travel Comprehensive', price: 162.22, reason: 'HTTP 503' });
  expect(screen.getByText('Protection could not be added')).toBeOnTheScreen();
  expect(
    screen.getByText(
      "Your flights are booked. We couldn't add Travel Comprehensive right now, so you have not been charged for it.",
    ),
  ).toBeOnTheScreen();
  expect(screen.getByText('€ 1.298,00')).toBeOnTheScreen();
  expect(screen.queryByText(/HTTP 503/)).toBeNull();
});

test('a declined offer is acknowledged', async () => {
  await showConfirmation({ status: 'declined' });
  expect(screen.getByText('You chose to travel without protection.')).toBeOnTheScreen();
});

test('when no offer was shown, protection is not mentioned', async () => {
  await showConfirmation({ status: 'unavailable' });
  expect(screen.queryByText(/protect/i)).toBeNull();
  expect(screen.getByText('€ 1.298,00')).toBeOnTheScreen();
});

test('shows the session’s API calls with the source badge', async () => {
  checkoutStore.logExchange(exchange({ label: 'Confirm offer' }));
  await showConfirmation({ status: 'declined' });
  expect(screen.getByText('XCOVER SANDBOX · LIVE')).toBeOnTheScreen();
  expect(screen.getByText('▾ API inspector · XCover calls (1)')).toBeOnTheScreen();
});

test('"Start a new booking" returns to checkout with a new PNR', async () => {
  await showConfirmation({ status: 'declined' });
  await userEvent.press(screen.getByText('Start a new booking'));
  await waitFor(() => expect(screen).toHavePathname('/'));
  await screen.findByText('Travel Comprehensive');
  const pnr = mockApi.fetchOffer.mock.calls[0][0].bookingReference;
  expect(pnr).not.toBe('ABC234');
  expect(screen.getByText(`Your trip · Booking ${pnr}`)).toBeOnTheScreen();
});
