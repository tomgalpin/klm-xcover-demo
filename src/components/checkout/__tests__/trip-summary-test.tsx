import { render, screen } from '@testing-library/react-native';

import { itineraryFor, MARKETS } from '@/lib/booking/itinerary';

import { TripSummary } from '../trip-summary';

describe('TripSummary', () => {
  test('shows the PNR, both flights and airport-local times', async () => {
    await render(<TripSummary itinerary={itineraryFor('ABC234')} market={MARKETS.GB} />);
    expect(screen.getByText('Your trip · Booking ABC234')).toBeOnTheScreen();
    expect(screen.getByText('Outbound · Fri, 12 Mar 2027 · KL641')).toBeOnTheScreen();
    expect(screen.getByText('Return · Sat, 20 Mar 2027 · KL642')).toBeOnTheScreen();
    for (const time of ['10:15', '12:35', '17:30', '07:05']) expect(screen.getByText(time)).toBeOnTheScreen();
    expect(screen.getAllByText('AMS · Amsterdam')).toHaveLength(2);
    expect(screen.getAllByText('JFK · New York')).toHaveLength(2);
  });

  test('formats dates in the market locale', async () => {
    await render(<TripSummary itinerary={itineraryFor('ABC234')} market={MARKETS.NL} />);
    expect(screen.getByText('Outbound · vr 12 mrt 2027 · KL641')).toBeOnTheScreen();
  });

  test('lists two passengers with the same first name without a key clash', async () => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    const itinerary = itineraryFor('ABC234');
    itinerary.travellers = [
      { firstName: 'Daan', lastName: 'de Vries', birthDate: '1986-09-02' },
      { firstName: 'Daan', lastName: 'de Vries', birthDate: '2015-06-01' },
    ];
    await render(<TripSummary itinerary={itinerary} market={MARKETS.NL} />);
    expect(screen.getAllByText('Daan de Vries')).toHaveLength(2);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  test('lists the passengers and cabin', async () => {
    await render(<TripSummary itinerary={itineraryFor('ABC234')} market={MARKETS.NL} />);
    expect(screen.getByText('Passengers (2) · Economy')).toBeOnTheScreen();
    expect(screen.getByText('Sanne de Vries')).toBeOnTheScreen();
    expect(screen.getByText('Daan de Vries')).toBeOnTheScreen();
  });
});
