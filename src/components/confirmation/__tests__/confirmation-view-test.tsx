import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { ConfirmationView } from '@/components/confirmation/confirmation-view';
import { checkoutStore, useCheckoutState } from '@/lib/checkout-store';
import { offerExchange } from '@/test-utils/fixtures';

/** A stand-in home route that shows the current booking state. */
function Home() {
  const { bookingReference, result } = useCheckoutState();
  return <Text>{`Home: ${bookingReference ? 'new PNR' : 'no PNR'}, ${result ? 'old result' : 'no result'}`}</Text>;
}

/** Renders the view on its own, with a home route that "Start a new booking" returns to. */
const renderView = () =>
  renderRouter({ index: Home, confirmation: () => <ConfirmationView /> }, { initialUrl: '/confirmation' });

beforeEach(() => checkoutStore.resetSession());

test('shows the stored result: booking, total paid, outcome and logged calls', async () => {
  checkoutStore.logExchange(offerExchange('NL'));
  checkoutStore.setResult({
    marketId: 'NL',
    tripId: 'NYC',
    bookingReference: 'ABC234',
    paymentReference: 'PSP123',
    fareTotal: 1298,
    protection: { status: 'declined' },
    demoNote: 'A demo note',
  });
  await renderView();
  expect(screen.getByText('Booking confirmed')).toBeOnTheScreen();
  expect(screen.getByText('€ 1.298,00')).toBeOnTheScreen();
  expect(screen.getByText('A demo note')).toBeOnTheScreen();
  expect(screen.getByText('XCOVER SANDBOX · LIVE')).toBeOnTheScreen();
  expect(screen.getByText('▾ API inspector · XCover calls (1)')).toBeOnTheScreen();
});

test('without a result, says there is no booking yet', async () => {
  await renderView();
  expect(screen.getByText('No booking yet')).toBeOnTheScreen();
});

test('"Start a new booking" clears the result, creates a new PNR and goes home', async () => {
  checkoutStore.setResult({
    marketId: 'NL',
    tripId: 'NYC',
    bookingReference: 'ABC234',
    paymentReference: 'PSP123',
    fareTotal: 1298,
    protection: { status: 'declined' },
  });
  await renderView();
  await userEvent.press(screen.getByText('Start a new booking'));
  await waitFor(() => expect(screen).toHavePathname('/'));
  expect(screen.getByText('Home: new PNR, no result')).toBeOnTheScreen();
});
