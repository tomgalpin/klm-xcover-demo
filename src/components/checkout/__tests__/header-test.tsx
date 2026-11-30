import { render, screen } from '@testing-library/react-native';

import { CheckoutHeader } from '../header';

describe('CheckoutHeader', () => {
  test('shows the KLM header', async () => {
    await render(<CheckoutHeader mode={null} />);
    expect(screen.getByText('KLM')).toBeOnTheScreen();
    expect(screen.getByText('Booking · Extras & payment')).toBeOnTheScreen();
  });

  test('labels a live sandbox session', async () => {
    await render(<CheckoutHeader mode="live" />);
    expect(screen.getByText('XCOVER SANDBOX · LIVE')).toBeOnTheScreen();
  });

  test('labels mock data, so it is never mistaken for a live integration', async () => {
    await render(<CheckoutHeader mode="mock" />);
    expect(screen.getByText('MOCK DATA')).toBeOnTheScreen();
  });

  test('shows no badge before the first call', async () => {
    await render(<CheckoutHeader mode={null} />);
    expect(screen.queryByText(/LIVE|MOCK/)).toBeNull();
  });
});
