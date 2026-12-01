import { render, screen } from '@testing-library/react-native';

import { TRIPS } from '@/lib/booking/itinerary';

import { SegmentRow } from '../segment-row';

describe('SegmentRow', () => {
  test('shows the date, flight number and airport-local times', async () => {
    await render(<SegmentRow label="Outbound" segment={TRIPS.NYC.outbound} locale="en-GB" />);
    expect(screen.getByText('Outbound · Fri, 12 Mar 2027 · KL641')).toBeOnTheScreen();
    expect(screen.getByText('10:15')).toBeOnTheScreen();
    expect(screen.getByText('12:35')).toBeOnTheScreen();
    expect(screen.getByText('AMS · Amsterdam')).toBeOnTheScreen();
    expect(screen.getByText('JFK · New York')).toBeOnTheScreen();
  });

  test('formats the date in the given locale', async () => {
    await render(<SegmentRow label="Return" segment={TRIPS.NYC.inbound!} locale="nl-NL" />);
    expect(screen.getByText('Return · za 20 mrt 2027 · KL642')).toBeOnTheScreen();
  });
});
