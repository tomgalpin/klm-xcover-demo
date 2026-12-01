import { userEvent } from '@testing-library/react-native';
import { act, renderRouter, screen, testRouter, waitFor } from 'expo-router/testing-library';

import RootLayout from '@/app/_layout';
import ConfirmationScreen from '@/app/confirmation';
import CheckoutScreen from '@/app/index';
import * as api from '@/lib/api';
import { isBookingReference } from '@/lib/booking/itinerary';
import { checkoutStore } from '@/lib/checkout-store';
import { isUuid } from '@/lib/validation';
import type { BookingResponse } from '@/lib/xcover/types';
import { booking, exchange, liveOffer, offerExchange } from '@/test-utils/fixtures';

jest.mock('@/lib/api', () => ({
  fetchOffer: jest.fn(),
  confirmProtection: jest.fn(),
  declineProtection: jest.fn(),
}));
const mockApi = jest.mocked(api);

const NL_PRODUCT_ID = liveOffer('NL').products[0].id;
const NL_OFFER_ID = liveOffer('NL').id;
const PAYMENT = { timeout: 3000 }; // the simulated Adyen authorisation takes 700ms

const renderApp = () =>
  renderRouter({ _layout: RootLayout, index: CheckoutScreen, confirmation: ConfirmationScreen }, { initialUrl: '/' });

/** The PNR the screen created and sent with its first offer request. */
const pnr = () => mockApi.fetchOffer.mock.calls[0][0].bookingReference;

const payButton = () => screen.getByRole('button', { name: /^Pay / });

beforeEach(() => {
  checkoutStore.resetSession();
  jest.clearAllMocks();
  mockApi.fetchOffer.mockImplementation(async ({ marketId }) => offerExchange(marketId));
  mockApi.confirmProtection.mockResolvedValue(
    exchange({ label: 'Confirm offer', response: { status: 200, body: booking() } }),
  );
  mockApi.declineProtection.mockResolvedValue(
    exchange({ label: 'Opt out', response: { status: 204, body: null } }),
  );
});

describe('loading the checkout', () => {
  test('creates a PNR on the client and requests the NL offer for it', async () => {
    await renderApp();
    await screen.findByText('Travel Comprehensive');
    expect(mockApi.fetchOffer).toHaveBeenCalledTimes(1);
    expect(mockApi.fetchOffer).toHaveBeenCalledWith({ marketId: 'NL', tripId: 'NYC', bookingReference: expect.any(String), simulate: undefined }, expect.any(AbortSignal));
    expect(isBookingReference(pnr())).toBe(true);
    expect(screen.getByText(`Your trip · Booking ${pnr()}`)).toBeOnTheScreen();
  });

  test('shows the live offer, the LIVE badge, the presenter note and the logged call', async () => {
    await renderApp();
    await screen.findByText('Travel Comprehensive');
    expect(screen.getByText('XCOVER SANDBOX · LIVE')).toBeOnTheScreen();
    expect(screen.getByText('€ 162,22')).toBeOnTheScreen();
    expect(screen.getByText('Offer shown · XCover answered in 210 ms.')).toBeOnTheScreen();
    expect(screen.getByText('▾ API inspector · XCover calls (1)')).toBeOnTheScreen();
  });

  test('disables Pay until the offer has loaded', async () => {
    let resolveOffer!: (value: ReturnType<typeof offerExchange>) => void;
    mockApi.fetchOffer.mockImplementation(() => new Promise((resolve) => (resolveOffer = resolve)));
    await renderApp();
    expect(await screen.findByText('Finding cover for your trip…')).toBeOnTheScreen();
    expect(payButton()).toBeDisabled();
    await waitFor(() => expect(mockApi.fetchOffer).toHaveBeenCalled());
    await act(async () => resolveOffer(offerExchange('NL')));
    await waitFor(() => expect(payButton()).toBeEnabled());
  });

  test('labels mock mode in the header and footnote', async () => {
    mockApi.fetchOffer.mockImplementation(async ({ marketId }) => offerExchange(marketId, { source: 'mock' }));
    await renderApp();
    expect(await screen.findByText('MOCK DATA')).toBeOnTheScreen();
    expect(screen.getByText(/currently mock mode: no sandbox credentials configured/)).toBeOnTheScreen();
  });
});

describe('opting in', () => {
  test('payment is blocked until the traveller chooses', async () => {
    await renderApp();
    await screen.findByText('Travel Comprehensive');
    await userEvent.press(payButton());
    expect(screen.getByText('Please complete this selection to continue')).toBeOnTheScreen();
    expect(mockApi.confirmProtection).not.toHaveBeenCalled();
    expect(screen).toHavePathname('/');

    await userEvent.press(screen.getByText('Travel Comprehensive'));
    expect(screen.queryByText('Please complete this selection to continue')).toBeNull();
  });

  test('adds the premium to the total', async () => {
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    expect(screen.getByRole('button', { name: 'Pay € 1.460,22' })).toBeOnTheScreen();
    expect(screen.getByText('€ 1.460,22')).toBeOnTheScreen(); // price summary total
  });

  test('pays, confirms the policy after payment, and shows the confirmation', async () => {
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());

    expect(await screen.findByText('✓ Your trip is protected', {}, PAYMENT)).toBeOnTheScreen();
    expect(screen).toHavePathname('/confirmation');
    expect(mockApi.confirmProtection).toHaveBeenCalledTimes(1);
    const input = mockApi.confirmProtection.mock.calls[0][0];
    expect(input).toMatchObject({
      marketId: 'NL',
      bookingReference: pnr(),
      offerId: NL_OFFER_ID,
      quoteIds: [NL_PRODUCT_ID],
      totalPrice: 162.22,
      simulate: undefined,
    });
    expect(isUuid(input.idempotencyKey)).toBe(true);
    expect(input.paymentReference).toMatch(/^PSP[A-Z0-9]+$/);
    expect(screen.getByText('WFW2V-82ZZK-INS')).toBeOnTheScreen();
    expect(screen.getByText('€ 1.460,22')).toBeOnTheScreen(); // total paid
    expect(screen.getByText('▾ API inspector · XCover calls (2)')).toBeOnTheScreen();
  });

  test('a double-tap on Pay confirms only once', async () => {
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    const button = payButton();
    // The second tap lands while the first payment is still being authorised (700ms).
    await userEvent.press(button);
    await userEvent.press(button);
    await screen.findByText('✓ Your trip is protected', {}, PAYMENT);
    expect(mockApi.confirmProtection).toHaveBeenCalledTimes(1);
  });

  test('two taps in the same render (before the button can disable) still confirm only once', async () => {
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    const { onClick } = payButton().props as { onClick: (event: unknown) => void };
    const tap = { nativeEvent: {}, persist: () => {} };
    // Both presses run synchronously, before React re-renders the disabled button,
    // so only the synchronous guard in pay() can stop the second one.
    await act(async () => {
      onClick(tap);
      onClick(tap);
    });
    await screen.findByText('✓ Your trip is protected', {}, PAYMENT);
    expect(mockApi.confirmProtection).toHaveBeenCalledTimes(1);
  });

  test('if confirm fails, the flights are still booked and the traveller is not charged for cover', async () => {
    mockApi.confirmProtection.mockResolvedValue(
      exchange<BookingResponse>({
        label: 'Confirm offer',
        ok: false,
        error: 'HTTP 503',
        response: { status: 503, body: {} as BookingResponse },
      }),
    );
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());

    expect(await screen.findByText('Protection could not be added', {}, PAYMENT)).toBeOnTheScreen();
    expect(screen.getByText('Booking confirmed')).toBeOnTheScreen();
    expect(screen.getByText('€ 1.298,00')).toBeOnTheScreen(); // flights only
    expect(screen.getByText('Technical details are in the API inspector below.')).toBeOnTheScreen();
    expect(screen.queryByText(/Reason: HTTP/)).toBeNull();
  });

  test('if our server cannot be reached at confirm, the outcome is pending, not failed', async () => {
    mockApi.confirmProtection.mockRejectedValue(new Error('Network request failed'));
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());
    expect(await screen.findByText('Confirming your protection', {}, PAYMENT)).toBeOnTheScreen();
    expect(screen.queryByText('Protection could not be added')).toBeNull();
  });

  test('if confirm gets no answer (timeout), the outcome is pending: XCover may have created the policy', async () => {
    mockApi.confirmProtection.mockResolvedValue(
      exchange<BookingResponse>({ label: 'Confirm offer', ok: false, error: 'Timed out after 5000ms', response: null }),
    );
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());
    expect(await screen.findByText('Confirming your protection', {}, PAYMENT)).toBeOnTheScreen();
    expect(screen.getByText(/you'll only be charged for it if it's confirmed/)).toBeOnTheScreen();
    expect(screen.getByText('▾ API inspector · XCover calls (2)')).toBeOnTheScreen();
  });

  test('after paying, the checkout is replaced: going back cannot pay the same booking again', async () => {
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());
    await screen.findByText('✓ Your trip is protected', {}, PAYMENT);
    expect(screen).toHavePathname('/confirmation');
    expect(testRouter.canGoBack()).toBe(false);
  });

  test('a failed confirm without an error message is still reported as failed', async () => {
    mockApi.confirmProtection.mockResolvedValue(
      exchange<BookingResponse>({ ok: true, response: { status: 200, body: {} as BookingResponse } }),
    );
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());
    expect(await screen.findByText('Protection could not be added', {}, PAYMENT)).toBeOnTheScreen();
  });
});

describe('declining', () => {
  test('records the decline with XCover and confirms the flights only', async () => {
    await renderApp();
    await userEvent.press(await screen.findByText('Travel without protection'));
    expect(screen.getByText(/^Are you sure\? Without protection, your €\s?1\.298,00 trip/)).toBeOnTheScreen();
    await userEvent.press(payButton());

    expect(await screen.findByText('You chose to travel without protection.', {}, PAYMENT)).toBeOnTheScreen();
    expect(mockApi.declineProtection).toHaveBeenCalledWith(NL_OFFER_ID);
    expect(mockApi.confirmProtection).not.toHaveBeenCalled();
  });

  test('a failed opt-out call never affects the booking', async () => {
    mockApi.declineProtection.mockRejectedValue(new Error('down'));
    await renderApp();
    await userEvent.press(await screen.findByText('Travel without protection'));
    await userEvent.press(payButton());
    expect(await screen.findByText('You chose to travel without protection.', {}, PAYMENT)).toBeOnTheScreen();
  });
});

describe('when no offer is available, checkout continues without insurance', () => {
  test.each([
    [
      'XCover returns an error',
      exchange({ ok: false, error: 'HTTP 503', response: { status: 503, body: {} } }),
      'Offer hidden (XCover returned HTTP 503). The traveller can still pay for their flights.',
    ],
    [
      'XCover times out',
      exchange({ ok: false, error: 'Timed out after 1500ms', response: null }),
      'Offer hidden (Timed out after 1500ms). The traveller can still pay for their flights.',
    ],
    [
      'XCover fails without a message',
      exchange({ ok: false, error: undefined, response: null }),
      'Offer hidden (no response). The traveller can still pay for their flights.',
    ],
    [
      'XCover answers 200 with an empty body',
      exchange({ ok: true, response: { status: 200, body: null } }),
      'Offer hidden (XCover returned an empty or invalid offer). The traveller can still pay for their flights.',
    ],
    [
      'the offer has no products',
      exchange({ response: { status: 200, body: { ...liveOffer('NL'), products: [] } } }),
      'Offer hidden (no products for this trip). The traveller can still pay for their flights.',
    ],
  ])('%s', async (_label, reply, note) => {
    mockApi.fetchOffer.mockResolvedValue(reply as never);
    await renderApp();
    expect(await screen.findByText(note)).toBeOnTheScreen();
    expect(screen.queryByText('Travel Comprehensive')).toBeNull();

    await userEvent.press(screen.getByRole('button', { name: 'Pay € 1.298,00' }));
    expect(await screen.findByText('Booking confirmed', {}, PAYMENT)).toBeOnTheScreen();
    // No protection outcome is shown (the API inspector may still show XCover's raw response).
    for (const outcome of ['✓ Your trip is protected', 'Protection could not be added', 'Travel protection']) {
      expect(screen.queryByText(outcome)).toBeNull();
    }
    expect(mockApi.confirmProtection).not.toHaveBeenCalled();
    expect(mockApi.declineProtection).not.toHaveBeenCalled();
  });

  test('our own server does not respond', async () => {
    mockApi.fetchOffer.mockRejectedValue(new Error('Network request failed'));
    await renderApp();
    expect(
      await screen.findByText('Offer hidden (our server did not respond). The traveller can still pay for their flights.'),
    ).toBeOnTheScreen();
    expect(payButton()).toBeEnabled();
  });
});

describe('switching market', () => {
  test('requests a new offer in the market currency and clears the previous choice', async () => {
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(screen.getByRole('button', { name: 'United Kingdom · GBP' }));

    expect(await screen.findByText('£165.41')).toBeOnTheScreen();
    expect(mockApi.fetchOffer).toHaveBeenLastCalledWith({ marketId: 'GB', tripId: 'NYC', bookingReference: pnr(), simulate: undefined }, expect.any(AbortSignal));
    expect(screen.getByRole('button', { name: 'Pay £1,124.00' })).toBeOnTheScreen();
  });

  test('Sweden: the same integration prices the offer and the fare in kronor', async () => {
    await renderApp();
    await screen.findByText('Travel Comprehensive');
    await userEvent.press(screen.getByRole('button', { name: 'Sweden · SEK' }));

    expect(await screen.findByText('1 837,55 kr')).toBeOnTheScreen();
    expect(mockApi.fetchOffer).toHaveBeenLastCalledWith({ marketId: 'SE', tripId: 'NYC', bookingReference: pnr(), simulate: undefined }, expect.any(AbortSignal));
    expect(screen.getByRole('button', { name: 'Pay 14 950,00 kr' })).toBeOnTheScreen();
  });

  test('rapid switching sends one request, not a burst (sandbox allows 2 requests per second)', async () => {
    await renderApp();
    await screen.findByText('Travel Comprehensive');
    expect(mockApi.fetchOffer).toHaveBeenCalledTimes(1);
    await userEvent.press(screen.getByRole('button', { name: 'United Kingdom · GBP' }));
    await userEvent.press(screen.getByRole('button', { name: 'Netherlands · EUR' }));
    await userEvent.press(screen.getByRole('button', { name: 'United Kingdom · GBP' }));
    expect(await screen.findByText('£165.41')).toBeOnTheScreen();
    expect(mockApi.fetchOffer).toHaveBeenCalledTimes(2);
    expect(mockApi.fetchOffer.mock.calls[1][0].marketId).toBe('GB');
  });

  test('hides an offer priced in a different currency from the market', async () => {
    mockApi.fetchOffer.mockImplementation(async () => offerExchange('NL')); // EUR offer for every market
    await renderApp();
    await screen.findByText('Travel Comprehensive');
    await userEvent.press(screen.getByRole('button', { name: 'United Kingdom · GBP' }));
    expect(
      await screen.findByText(
        'Offer hidden (offer is in EUR, expected GBP). The traveller can still pay for their flights.',
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Travel Comprehensive')).toBeNull();
  });

  test('pressing the current market does not refetch', async () => {
    await renderApp();
    await screen.findByText('Travel Comprehensive');
    await userEvent.press(screen.getByRole('button', { name: 'Netherlands · EUR' }));
    expect(mockApi.fetchOffer).toHaveBeenCalledTimes(1);
  });

  test('ignores a late answer for the market the traveller has left', async () => {
    let resolveNl!: (value: ReturnType<typeof offerExchange>) => void;
    mockApi.fetchOffer.mockImplementationOnce(() => new Promise((resolve) => (resolveNl = resolve)));
    await renderApp();
    await waitFor(() => expect(mockApi.fetchOffer).toHaveBeenCalledTimes(1));
    await userEvent.press(await screen.findByRole('button', { name: 'United Kingdom · GBP' }));
    expect(mockApi.fetchOffer.mock.calls[0][1]?.aborted).toBe(true); // the NL request is cancelled
    expect(await screen.findByText('£165.41')).toBeOnTheScreen();

    await act(async () => resolveNl(offerExchange('NL')));
    expect(screen.queryByText('€ 162,22')).toBeNull();
    expect(screen.getByText('£165.41')).toBeOnTheScreen();
  });
});

test('a product without content still shows a generic title and price line', async () => {
  mockApi.fetchOffer.mockImplementation(async () => {
    const reply = offerExchange('NL');
    reply.response!.body.content!.products = [];
    return reply;
  });
  await renderApp();
  await userEvent.press(await screen.findByText('Option 1'));
  expect(screen.getByText('Travel protection')).toBeOnTheScreen(); // price summary line
});

test('ignores a late failure for the market the traveller has left', async () => {
  let rejectNl!: (error: Error) => void;
  mockApi.fetchOffer.mockImplementationOnce(() => new Promise((_resolve, reject) => (rejectNl = reject)));
  await renderApp();
  await waitFor(() => expect(mockApi.fetchOffer).toHaveBeenCalledTimes(1));
  await userEvent.press(await screen.findByRole('button', { name: 'United Kingdom · GBP' }));
  expect(await screen.findByText('£165.41')).toBeOnTheScreen();
  await act(async () => rejectNl(new Error('late')));
  expect(screen.getByText('£165.41')).toBeOnTheScreen();
  expect(screen.queryByText(/our server did not respond/)).toBeNull();
});

describe('switching trip', () => {
  test('requests a new offer for the trip and shows its flights, travellers and fare', async () => {
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(screen.getByText('Barcelona · one-way · 1 adult'));

    await waitFor(() =>
      expect(mockApi.fetchOffer).toHaveBeenLastCalledWith(
        { marketId: 'NL', tripId: 'BCN', bookingReference: pnr(), simulate: undefined },
        expect.any(AbortSignal),
      ),
    );
    expect(await screen.findByText('Travel Comprehensive')).toBeOnTheScreen();
    expect(screen.getByText('One-way')).toBeOnTheScreen();
    expect(screen.getByText('Lars Bakker')).toBeOnTheScreen();
    expect(screen.getByText('Flights (1 passenger, incl. taxes)')).toBeOnTheScreen();
    // The previous choice is cleared: Pay shows the new fare only.
    expect(screen.getByRole('button', { name: /^Pay €\s?139,00$/ })).toBeOnTheScreen();
  });

  test('confirms the policy for the chosen trip and shows its flights on the confirmation', async () => {
    await renderApp();
    await screen.findByText('Travel Comprehensive');
    await userEvent.press(screen.getByText('Dubai · 2 adults, 1 child'));
    await waitFor(() => expect(mockApi.fetchOffer.mock.lastCall?.[0].tripId).toBe('DXB'));
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());
    await screen.findByText('✓ Your trip is protected', {}, PAYMENT);
    expect(mockApi.confirmProtection.mock.calls[0][0].tripId).toBe('DXB');
    expect(screen.getByText('KL427 / KL428')).toBeOnTheScreen();
    expect(screen.getByText('XCover sends the policy documents to emma.jansen@example.com.')).toBeOnTheScreen();
  });

  test('a trip XCover rejects (seniors) hides the offer; the flights still sell, with a demo note', async () => {
    mockApi.fetchOffer.mockImplementation(async ({ tripId, marketId }) =>
      tripId === 'LIS'
        ? exchange({
            ok: false,
            error: 'HTTP 422',
            response: { status: 422, body: { errors: [{ details: ['Policy does not cover seniors.'] }] } },
          }) as never
        : offerExchange(marketId),
    );
    await renderApp();
    await screen.findByText('Travel Comprehensive');
    await userEvent.press(screen.getByText('Lisbon · 2 seniors'));
    expect(await screen.findByText(/^Offer hidden \(XCover returned HTTP 422\)/)).toBeOnTheScreen();
    expect(screen.queryByText('Travel Comprehensive')).toBeNull();

    await userEvent.press(payButton());
    expect(await screen.findByText('Booking confirmed', {}, PAYMENT)).toBeOnTheScreen();
    expect(screen.getByText('KL1691 / KL1692')).toBeOnTheScreen();
    expect(screen.getByText(/^Create offer failed: XCover returned HTTP 422/)).toBeOnTheScreen();
  });

  test('pressing the current trip does not refetch', async () => {
    await renderApp();
    await screen.findByText('Travel Comprehensive');
    await userEvent.press(screen.getByText('New York · 2 adults'));
    expect(mockApi.fetchOffer).toHaveBeenCalledTimes(1);
  });
});

describe('demo fault controls', () => {
  test('an offer fault refetches the offer with the fault', async () => {
    await renderApp();
    await screen.findByText('Travel Comprehensive');
    await userEvent.press(screen.getByText('Offer times out'));
    await waitFor(() =>
      expect(mockApi.fetchOffer).toHaveBeenLastCalledWith({ marketId: 'NL', tripId: 'NYC', bookingReference: pnr(), simulate: 'offer-timeout' }, expect.any(AbortSignal)),
    );

    await userEvent.press(screen.getByText('Normal'));
    await waitFor(() =>
      expect(mockApi.fetchOffer).toHaveBeenLastCalledWith({ marketId: 'NL', tripId: 'NYC', bookingReference: pnr(), simulate: undefined }, expect.any(AbortSignal)),
    );
    expect(mockApi.fetchOffer).toHaveBeenCalledTimes(3);
  });

  test('"Confirm fails" applies at payment without refetching the offer', async () => {
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(screen.getByText('Confirm fails'));
    expect(mockApi.fetchOffer).toHaveBeenCalledTimes(1);
    // The traveller's choice survives switching the fault.
    expect(screen.getByRole('button', { name: /^Pay €\s?1\.460,22$/ })).toBeOnTheScreen();

    await userEvent.press(payButton());
    await waitFor(() => expect(mockApi.confirmProtection).toHaveBeenCalled(), PAYMENT);
    expect(mockApi.confirmProtection.mock.calls[0][0].simulate).toBe('confirm-down');
  });

  test('pressing the active fault again does nothing', async () => {
    await renderApp();
    await screen.findByText('Travel Comprehensive');
    await userEvent.press(screen.getByText('Normal'));
    expect(mockApi.fetchOffer).toHaveBeenCalledTimes(1);
  });

  test('controls and market switch are locked while paying', async () => {
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());
    expect(screen.getByRole('button', { name: 'Processing payment…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'United Kingdom · GBP' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Offer API down' })).toBeDisabled();
    await screen.findByText('✓ Your trip is protected', {}, PAYMENT);
  });
});

describe('demo note on the confirmation (how the app handled an XCover error)', () => {
  const NOTE_TITLE = 'Demo note · how the app handled an XCover error';

  test('an offer that failed: explains it was hidden and the flights still sold', async () => {
    mockApi.fetchOffer.mockResolvedValue(
      exchange({ ok: false, error: 'HTTP 503', simulated: 'offer-down', response: { status: 503, body: {} } }) as never,
    );
    await renderApp();
    await screen.findByText(/^Offer hidden/);
    await userEvent.press(payButton());
    expect(await screen.findByText(NOTE_TITLE, {}, PAYMENT)).toBeOnTheScreen();
    expect(
      screen.getByText(/^Create offer failed: XCover returned HTTP 503 \(simulated demo fault\)\. The offer was hidden/),
    ).toBeOnTheScreen();
  });

  test('our server not answering for the offer is explained too', async () => {
    mockApi.fetchOffer.mockRejectedValue(new Error('Network request failed'));
    await renderApp();
    await screen.findByText(/^Offer hidden/);
    await userEvent.press(payButton());
    expect(await screen.findByText(/^Create offer failed: our server did not respond\./, {}, PAYMENT)).toBeOnTheScreen();
  });

  test('a failed confirm: status, retries, flights kept, not charged', async () => {
    mockApi.confirmProtection.mockResolvedValue(
      exchange<BookingResponse>({
        label: 'Confirm offer',
        ok: false,
        attempts: 3,
        error: 'HTTP 503',
        simulated: 'confirm-down',
        response: { status: 503, body: {} as BookingResponse },
      }),
    );
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());
    expect(await screen.findByText('Protection could not be added', {}, PAYMENT)).toBeOnTheScreen();
    expect(screen.getByText(/^Confirm returned HTTP 503 after 3 attempts \(simulated demo fault\)/)).toBeOnTheScreen();
  });

  test('a confirm with no answer: explained as pending', async () => {
    mockApi.confirmProtection.mockResolvedValue(
      exchange<BookingResponse>({ label: 'Confirm offer', ok: false, error: 'Timed out after 5000ms', response: null }),
    );
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());
    expect(await screen.findByText(/^Confirm got no answer from XCover/, {}, PAYMENT)).toBeOnTheScreen();
  });

  test('no note when everything worked', async () => {
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());
    await screen.findByText('✓ Your trip is protected', {}, PAYMENT);
    expect(screen.queryByText(NOTE_TITLE)).toBeNull();
  });

  test('no note when the traveller declined', async () => {
    await renderApp();
    await userEvent.press(await screen.findByText('Travel without protection'));
    await userEvent.press(payButton());
    await screen.findByText('You chose to travel without protection.', {}, PAYMENT);
    expect(screen.queryByText(NOTE_TITLE)).toBeNull();
  });

  test('a failed offer followed by a successful one leaves no stale note', async () => {
    mockApi.fetchOffer.mockImplementationOnce(async () =>
      exchange({ ok: false, error: 'HTTP 503', response: { status: 503, body: {} } }) as never,
    );
    await renderApp();
    await screen.findByText(/^Offer hidden/);
    await userEvent.press(screen.getByRole('button', { name: 'United Kingdom · GBP' }));
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());
    await screen.findByText('✓ Your trip is protected', {}, PAYMENT);
    expect(screen.queryByText(NOTE_TITLE)).toBeNull();
  });
});

describe('starting a new booking', () => {
  test('creates a new PNR (one policy per PNR) with a new idempotency key', async () => {
    await renderApp();
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());
    await screen.findByText('✓ Your trip is protected', {}, PAYMENT);
    const first = mockApi.confirmProtection.mock.calls[0][0];

    await userEvent.press(screen.getByText('Start a new booking'));
    await waitFor(() => expect(screen).toHavePathname('/'));
    await userEvent.press(await screen.findByText('Travel Comprehensive'));
    await userEvent.press(payButton());
    await screen.findByText('✓ Your trip is protected', {}, PAYMENT);
    const second = mockApi.confirmProtection.mock.calls[1][0];

    expect(second.bookingReference).not.toBe(first.bookingReference);
    expect(second.idempotencyKey).not.toBe(first.idempotencyKey);
  });
});
