import { render, screen, userEvent } from '@testing-library/react-native';

import { TRIPS, TRIP_IDS } from '@/lib/booking/itinerary';

import { TripSwitcher } from '../trip-switcher';

describe('TripSwitcher', () => {
  test('lists every sample booking and marks the current one', async () => {
    await render(<TripSwitcher value="DXB" onChange={() => {}} />);
    expect(screen.getByText('Sample booking')).toBeOnTheScreen();
    for (const id of TRIP_IDS) expect(screen.getByRole('button', { name: TRIPS[id].label })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Dubai · 2 adults, 1 child' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'New York · 2 adults' })).not.toBeSelected();
  });

  test('reports the trip the presenter picks', async () => {
    const onChange = jest.fn();
    await render(<TripSwitcher value="NYC" onChange={onChange} />);
    await userEvent.press(screen.getByText('Cape Town · family of 4'));
    expect(onChange).toHaveBeenCalledWith('CPT');
  });

  test('is locked while a payment is processing', async () => {
    const onChange = jest.fn();
    await render(<TripSwitcher value="NYC" onChange={onChange} disabled />);
    expect(screen.getByRole('button', { name: 'Lisbon · 2 seniors' })).toBeDisabled();
    await userEvent.press(screen.getByText('Lisbon · 2 seniors'));
    expect(onChange).not.toHaveBeenCalled();
  });
});
