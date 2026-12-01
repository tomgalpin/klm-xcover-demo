import { render, screen } from '@testing-library/react-native';

import type { CheckoutResult } from '@/lib/checkout-store';
import { booking } from '@/test-utils/fixtures';

import { ProtectionResult } from '../protection-result';

const result = (protection: CheckoutResult['protection']): CheckoutResult => ({
  marketId: 'NL',
  tripId: 'DXB',
  bookingReference: 'ABC234',
  paymentReference: 'PSP123',
  fareTotal: 2385,
  protection,
});

describe('ProtectionResult', () => {
  test('confirmed: policy, premium in the market format, the lead traveller of the booked trip, and the links', async () => {
    await render(
      <ProtectionResult result={result({ status: 'confirmed', productTitle: 'Travel Comprehensive', price: 203.48, booking: booking({ total_price: 203.48 }) })} />,
    );
    expect(screen.getByText('✓ Your trip is protected')).toBeOnTheScreen();
    expect(screen.getByText('WFW2V-82ZZK-INS')).toBeOnTheScreen();
    expect(screen.getByText('€ 203,48')).toBeOnTheScreen();
    expect(screen.getByText('XCover sends the policy documents to emma.jansen@example.com.')).toBeOnTheScreen();
    expect(screen.getAllByRole('link')).toHaveLength(3);
  });

  test('pending: says the policy is being confirmed, not that it failed', async () => {
    await render(<ProtectionResult result={result({ status: 'pending', productTitle: 'Travel Comprehensive', price: 1 })} />);
    expect(screen.getByText('Confirming your protection')).toBeOnTheScreen();
  });

  test('failed: flights booked, not charged, no raw error', async () => {
    await render(
      <ProtectionResult
        result={result({ status: 'failed', productTitle: 'Travel Comprehensive', price: 1, reason: 'HTTP 503' })}
      />,
    );
    expect(screen.getByText('Protection could not be added')).toBeOnTheScreen();
    expect(screen.queryByText(/HTTP 503/)).toBeNull();
  });

  test('declined: acknowledged', async () => {
    await render(<ProtectionResult result={result({ status: 'declined' })} />);
    expect(screen.getByText('You chose to travel without protection.')).toBeOnTheScreen();
  });

  test('unavailable: renders nothing', async () => {
    await render(<ProtectionResult result={result({ status: 'unavailable' })} />);
    expect(screen.toJSON()).toBeNull();
  });
});
