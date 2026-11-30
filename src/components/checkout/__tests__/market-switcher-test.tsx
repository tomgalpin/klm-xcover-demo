import { render, screen, userEvent } from '@testing-library/react-native';

import { MarketSwitcher } from '../market-switcher';

describe('MarketSwitcher', () => {
  test('lists both markets with their currency, without emoji flags (they don’t render on iOS)', async () => {
    await render(<MarketSwitcher value="NL" onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Netherlands · EUR' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'United Kingdom · GBP' })).toBeOnTheScreen();
    expect(screen.queryByText(/🇳🇱|🇬🇧/)).toBeNull();
  });

  test('marks the current market as selected', async () => {
    await render(<MarketSwitcher value="GB" onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'United Kingdom · GBP' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Netherlands · EUR' })).not.toBeSelected();
  });

  test('reports the market the traveller picks', async () => {
    const onChange = jest.fn();
    await render(<MarketSwitcher value="NL" onChange={onChange} />);
    await userEvent.press(screen.getByText('United Kingdom · GBP'));
    expect(onChange).toHaveBeenCalledWith('GB');
  });

  test('is locked while a payment is processing', async () => {
    const onChange = jest.fn();
    await render(<MarketSwitcher value="NL" onChange={onChange} disabled />);
    expect(screen.getByRole('button', { name: 'United Kingdom · GBP' })).toBeDisabled();
    await userEvent.press(screen.getByText('United Kingdom · GBP'));
    expect(onChange).not.toHaveBeenCalled();
  });
});
