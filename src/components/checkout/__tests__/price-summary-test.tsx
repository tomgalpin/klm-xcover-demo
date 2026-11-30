import { render, screen } from '@testing-library/react-native';

import { MARKETS } from '@/lib/booking/itinerary';

import { PriceSummary } from '../price-summary';

describe('PriceSummary', () => {
  test('shows the flights only when no protection is chosen', async () => {
    await render(<PriceSummary market={MARKETS.NL} fareTotal={1298} passengers={2} protection={null} />);
    expect(screen.getByText('Flights (2 passengers, incl. taxes)')).toBeOnTheScreen();
    expect(screen.getAllByText('€ 1.298,00')).toHaveLength(2); // line + total
    expect(screen.queryByText('Travel Comprehensive')).toBeNull();
  });

  test('adds the protection line and total in the market currency', async () => {
    await render(
      <PriceSummary
        market={MARKETS.GB}
        fareTotal={1124}
        passengers={2}
        protection={{ title: 'Travel Comprehensive', amount: 165.41 }}
      />,
    );
    expect(screen.getByText('Travel Comprehensive')).toBeOnTheScreen();
    expect(screen.getByText('£165.41')).toBeOnTheScreen();
    expect(screen.getByText('£1,289.41')).toBeOnTheScreen();
  });

  test('says "passenger" for a single traveller', async () => {
    await render(<PriceSummary market={MARKETS.NL} fareTotal={139} passengers={1} protection={null} />);
    expect(screen.getByText('Flights (1 passenger, incl. taxes)')).toBeOnTheScreen();
  });
});
