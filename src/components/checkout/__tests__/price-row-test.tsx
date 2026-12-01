import { render, screen } from '@testing-library/react-native';

import { PriceRow } from '../price-row';

describe('PriceRow', () => {
  test('shows a label and a value', async () => {
    await render(<PriceRow label="Flights (2 passengers, incl. taxes)" value="€ 1.298,00" />);
    expect(screen.getByText('Flights (2 passengers, incl. taxes)')).toBeOnTheScreen();
    expect(screen.getByText('€ 1.298,00')).toBeOnTheScreen();
  });

  test('emphasises the total', async () => {
    await render(<PriceRow label="Total" value="€ 1.460,22" strong />);
    expect(screen.getByText('Total')).toHaveStyle({ fontWeight: '800' });
    expect(screen.getByText('€ 1.460,22')).toHaveStyle({ fontWeight: '800' });
  });
});
