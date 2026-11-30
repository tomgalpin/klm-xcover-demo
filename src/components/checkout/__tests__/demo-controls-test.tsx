import { render, screen, userEvent } from '@testing-library/react-native';

import { DemoControls } from '../demo-controls';

describe('DemoControls', () => {
  test('offers the normal mode and the three faults', async () => {
    await render(<DemoControls value={null} onChange={() => {}} offerNote={null} />);
    expect(screen.getByText('Demo controls · simulate XCover faults')).toBeOnTheScreen();
    for (const label of ['Normal', 'Offer times out', 'Offer API down', 'Confirm fails']) {
      expect(screen.getByRole('button', { name: label })).toBeOnTheScreen();
    }
    expect(screen.getByRole('button', { name: 'Normal' })).toBeSelected();
    expect(screen.getByText('All calls go to XCover as usual.')).toBeOnTheScreen();
  });

  test.each([
    ['Offer times out', 'offer-timeout'],
    ['Offer API down', 'offer-down'],
    ['Confirm fails', 'confirm-down'],
  ])('choosing "%s" reports %s', async (label, fault) => {
    const onChange = jest.fn();
    await render(<DemoControls value={null} onChange={onChange} offerNote={null} />);
    await userEvent.press(screen.getByText(label));
    expect(onChange).toHaveBeenCalledWith(fault);
  });

  test('choosing "Normal" reports null', async () => {
    const onChange = jest.fn();
    await render(<DemoControls value="offer-down" onChange={onChange} offerNote={null} />);
    await userEvent.press(screen.getByText('Normal'));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  test('explains the active fault', async () => {
    await render(<DemoControls value="confirm-down" onChange={() => {}} offerNote={null} />);
    expect(screen.getByRole('button', { name: 'Confirm fails' })).toBeSelected();
    expect(screen.getByText(/Confirm returns 503: retried with back-off/)).toBeOnTheScreen();
  });

  test('shows the presenter note about the offer', async () => {
    await render(<DemoControls value={null} onChange={() => {}} offerNote="Offer shown · XCover answered in 293 ms." />);
    expect(screen.getByText('Offer shown · XCover answered in 293 ms.')).toBeOnTheScreen();
  });

  test('is locked while a payment is processing', async () => {
    const onChange = jest.fn();
    await render(<DemoControls value={null} onChange={onChange} offerNote={null} disabled />);
    expect(screen.getByRole('button', { name: 'Confirm fails' })).toBeDisabled();
    await userEvent.press(screen.getByText('Confirm fails'));
    expect(onChange).not.toHaveBeenCalled();
  });

  test('treats an unknown value as Normal', async () => {
    await render(<DemoControls value={'bogus' as never} onChange={() => {}} offerNote={null} />);
    expect(screen.getByText('All calls go to XCover as usual.')).toBeOnTheScreen();
  });
});
