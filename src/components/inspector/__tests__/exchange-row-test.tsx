import { render, screen, userEvent } from '@testing-library/react-native';

import { exchange } from '@/test-utils/fixtures';

import { ExchangeRow } from '../exchange-row';

describe('ExchangeRow', () => {
  test('summarises the call: status, label, endpoint without the base path, latency and LIVE', async () => {
    await render(<ExchangeRow exchange={exchange({ latencyMs: 293 })} initiallyOpen={false} />);
    expect(screen.getByText('200')).toBeOnTheScreen();
    expect(screen.getByText('Create offer')).toBeOnTheScreen();
    expect(screen.getByText('POST /partners/E3CCM/offers/?include_content=true')).toBeOnTheScreen();
    expect(screen.getByText('293 ms')).toBeOnTheScreen();
    expect(screen.getByText('LIVE')).toBeOnTheScreen();
    expect(screen.queryByText('Request body')).toBeNull();
  });

  test('expands and collapses the details', async () => {
    await render(<ExchangeRow exchange={exchange()} initiallyOpen={false} />);
    await userEvent.press(screen.getByRole('button'));
    expect(screen.getByText('Request body')).toBeOnTheScreen();
    expect(screen.getByRole('button')).toBeExpanded();
    await userEvent.press(screen.getByRole('button'));
    expect(screen.queryByText('Request body')).toBeNull();
  });

  test('a simulated fault is labelled SIMULATED, never LIVE, with ERR when there was no response', async () => {
    await render(
      <ExchangeRow
        exchange={exchange({ simulated: 'offer-timeout', response: null, ok: false, error: 'Timed out after 1500ms' })}
        initiallyOpen
      />,
    );
    expect(screen.getByText('ERR')).toBeOnTheScreen();
    expect(screen.getByText('SIMULATED')).toBeOnTheScreen();
    expect(screen.queryByText('LIVE')).toBeNull();
    expect(screen.getByText(/Demo fault injected \(offer-timeout\)/)).toBeOnTheScreen();
  });
});
