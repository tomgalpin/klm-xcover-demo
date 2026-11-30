import { render, screen, userEvent, within } from '@testing-library/react-native';

import { exchange } from '@/test-utils/fixtures';

import { ApiInspector } from '../api-inspector';

const createOffer = exchange({
  label: 'Create offer',
  latencyMs: 293,
  response: { status: 200, body: { id: 'offer-1', products: [] } },
});
const confirm = exchange({
  label: 'Confirm offer',
  latencyMs: 830,
  request: {
    method: 'POST',
    url: 'https://api.xcover-staging.com/xcover/partners/E3CCM/offers/abc/confirm/',
    headers: { 'x-idempotency-key': 'idem-123', Authorization: 'Signature signature="[redacted]"' },
    body: { quotes: [{ id: 'q1' }] },
  },
  response: { status: 200, body: { id: 'JJGUW-MVNX4-INS', status: 'CONFIRMED' } },
});

describe('ApiInspector', () => {
  test('shows an empty state before any call', async () => {
    await render(<ApiInspector exchanges={[]} />);
    expect(screen.getByText('▾ API inspector · XCover calls (0)')).toBeOnTheScreen();
    expect(screen.getByText('Calls appear here as you use the checkout')).toBeOnTheScreen();
  });

  test('lists every call with status, endpoint, latency and source', async () => {
    await render(<ApiInspector exchanges={[confirm, createOffer]} />);
    expect(screen.getByText('▾ API inspector · XCover calls (2)')).toBeOnTheScreen();
    expect(screen.getByText('Server-side calls to the XCover sandbox')).toBeOnTheScreen();
    expect(screen.getByText('Confirm offer')).toBeOnTheScreen();
    expect(screen.getByText('POST /partners/E3CCM/offers/abc/confirm/')).toBeOnTheScreen();
    expect(screen.getByText('830 ms')).toBeOnTheScreen();
    expect(screen.getByText('293 ms')).toBeOnTheScreen();
    expect(screen.getAllByText('LIVE')).toHaveLength(2);
    expect(screen.getAllByText('200')).toHaveLength(2);
  });

  test('expands the newest call by default with URL, headers, request and response', async () => {
    await render(<ApiInspector exchanges={[confirm, createOffer]} />);
    expect(
      screen.getByText('POST https://api.xcover-staging.com/xcover/partners/E3CCM/offers/abc/confirm/'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Request headers (signature redacted)')).toBeOnTheScreen();
    expect(screen.getByText(/"x-idempotency-key": "idem-123"/)).toBeOnTheScreen();
    expect(screen.getByText(/signature=\\"\[redacted\]\\"/)).toBeOnTheScreen();
    expect(screen.getByText('Response · HTTP 200')).toBeOnTheScreen();
    expect(screen.getByText(/"id": "JJGUW-MVNX4-INS"/)).toBeOnTheScreen();
    expect(screen.getByText(/1 attempt$/)).toBeOnTheScreen();
    // Older calls start collapsed.
    expect(screen.getAllByText('Request body')).toHaveLength(1);
  });

  test('expands and collapses a call', async () => {
    await render(<ApiInspector exchanges={[confirm, createOffer]} />);
    const [newest, older] = screen.getAllByRole('button').slice(1);
    await userEvent.press(older);
    expect(screen.getAllByText('Request body')).toHaveLength(2);
    expect(older).toBeExpanded();
    await userEvent.press(newest);
    expect(screen.getAllByText('Request body')).toHaveLength(1);
    expect(newest).toBeCollapsed();
  });

  test('the whole panel can be collapsed', async () => {
    await render(<ApiInspector exchanges={[confirm]} />);
    await userEvent.press(screen.getByText('▾ API inspector · XCover calls (1)'));
    expect(screen.getByText('▸ API inspector · XCover calls (1)')).toBeOnTheScreen();
    expect(screen.queryByText('Confirm offer')).toBeNull();
  });

  test('labels mock calls MOCK', async () => {
    await render(<ApiInspector exchanges={[exchange({ source: 'mock' })]} />);
    expect(screen.getByText('MOCK')).toBeOnTheScreen();
    expect(screen.queryByText('LIVE')).toBeNull();
    expect(screen.getByText('Calls appear here as you use the checkout')).toBeOnTheScreen();
  });

  test('labels simulated faults SIMULATED only (they never reach XCover), and explains them', async () => {
    const simulated = exchange({
      simulated: 'offer-timeout',
      response: null,
      ok: false,
      error: 'Timed out after 1500ms',
      latencyMs: 1502,
    });
    await render(<ApiInspector exchanges={[simulated]} />);
    const row = screen.getAllByRole('button')[1];
    expect(within(row).getByText('SIMULATED')).toBeOnTheScreen();
    expect(within(row).queryByText('LIVE')).toBeNull();
    expect(within(row).getByText('ERR')).toBeOnTheScreen();
    expect(screen.getByText(/Demo fault injected \(offer-timeout\)/)).toBeOnTheScreen();
    expect(screen.getByText(/· Timed out after 1500ms$/)).toBeOnTheScreen();
    expect(screen.getByText('No response: Timed out after 1500ms', { exact: false })).toBeOnTheScreen();
  });

  test('shows retries and non-2xx statuses', async () => {
    await render(
      <ApiInspector
        exchanges={[exchange({ attempts: 3, ok: false, error: 'HTTP 503', response: { status: 503, body: {} } })]}
      />,
    );
    expect(screen.getByText('503')).toBeOnTheScreen();
    expect(screen.getByText(/3 attempts · HTTP 503$/)).toBeOnTheScreen();
  });

  test('handles requests without a body, empty responses and unparseable URLs', async () => {
    await render(
      <ApiInspector
        exchanges={[
          exchange({
            label: 'Opt out',
            request: { method: 'POST', url: 'not a url', headers: {} },
            response: { status: 204, body: null },
          }),
        ]}
      />,
    );
    // Shown as-is in both the row summary and the expanded detail.
    expect(screen.getAllByText('POST not a url')).toHaveLength(2);
    expect(screen.getByText('(no body)')).toBeOnTheScreen();
    expect(screen.getByText('(empty, null)')).toBeOnTheScreen();
  });

  test('shows a generic message when a failed call has no error text', async () => {
    await render(<ApiInspector exchanges={[exchange({ response: null, ok: false, error: undefined })]} />);
    expect(screen.getByText('"No response: unknown error"')).toBeOnTheScreen();
  });
});
