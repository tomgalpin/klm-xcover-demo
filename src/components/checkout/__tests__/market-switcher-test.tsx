import { render, screen, userEvent } from '@testing-library/react-native';

import { MarketSwitcher } from '../market-switcher';

describe('MarketSwitcher', () => {
  test('shows a tile per market with its code, country and currency, without emoji flags (they don’t render on iOS)', async () => {
    await render(<MarketSwitcher value="NL" onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Netherlands · EUR' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'United Kingdom · GBP' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Sweden · SEK' })).toBeOnTheScreen();
    for (const text of ['GB', 'SE', 'United Kingdom', 'Sweden', 'GBP', 'SEK']) {
      expect(screen.getByText(text)).toBeOnTheScreen();
    }
    expect(screen.queryByText(/🇳🇱|🇬🇧|🇸🇪/)).toBeNull();
  });

  test('explains why the market matters', async () => {
    await render(<MarketSwitcher value="NL" onChange={() => {}} />);
    expect(screen.getByText('Booking from')).toBeOnTheScreen();
    expect(screen.getByText(/One XCover integration, every market/)).toBeOnTheScreen();
  });

  test('marks the current market as selected, with a check mark', async () => {
    await render(<MarketSwitcher value="SE" onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Sweden · SEK' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Netherlands · EUR' })).not.toBeSelected();
    expect(screen.getByText('✓ SE')).toBeOnTheScreen();
    expect(screen.queryByText('✓ NL')).toBeNull();
  });

  test('reports the market the traveller picks', async () => {
    const onChange = jest.fn();
    await render(<MarketSwitcher value="NL" onChange={onChange} />);
    await userEvent.press(screen.getByRole('button', { name: 'Sweden · SEK' }));
    expect(onChange).toHaveBeenCalledWith('SE');
  });

  test('is locked while a payment is processing', async () => {
    const onChange = jest.fn();
    await render(<MarketSwitcher value="NL" onChange={onChange} disabled />);
    expect(screen.getByRole('button', { name: 'United Kingdom · GBP' })).toBeDisabled();
    await userEvent.press(screen.getByRole('button', { name: 'United Kingdom · GBP' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
