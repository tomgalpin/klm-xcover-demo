import { exchange, UUID_A, UUID_B, UUID_C } from '@/test-utils/fixtures';

import { confirmProtection, declineProtection, fetchOffer } from '../api';

function stubFetch(status: number, body: unknown) {
  return jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify(body), { status }));
}

const sent = (spy: jest.SpyInstance) => {
  const [url, init] = spy.mock.calls[0] as [string, RequestInit];
  return { url, method: init.method, headers: init.headers, body: JSON.parse(String(init.body)) };
};

afterEach(() => jest.restoreAllMocks());

describe('fetchOffer', () => {
  test('posts the market and PNR to our own server, never to XCover', async () => {
    const reply = exchange();
    const spy = stubFetch(200, { exchange: reply });
    await expect(fetchOffer({ marketId: 'GB', tripId: 'DXB', bookingReference: 'ABC234' })).resolves.toEqual(reply);
    expect(sent(spy)).toEqual({
      url: '/api/offer',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { marketId: 'GB', tripId: 'DXB', bookingReference: 'ABC234' },
    });
  });

  test('passes a demo fault through', async () => {
    const spy = stubFetch(200, { exchange: exchange() });
    await fetchOffer({ marketId: 'NL', tripId: 'NYC', bookingReference: 'ABC234', simulate: 'offer-timeout' });
    expect(sent(spy).body.simulate).toBe('offer-timeout');
  });

  test('throws the server’s error message when the request is rejected', async () => {
    stubFetch(400, { error: 'marketId must be "NL" or "GB"' });
    await expect(fetchOffer({ marketId: 'NL', tripId: 'NYC', bookingReference: 'bad' })).rejects.toThrow('marketId must be "NL" or "GB"');
  });

  test('throws a generic message when the server gives no reason', async () => {
    stubFetch(500, {});
    await expect(fetchOffer({ marketId: 'NL', tripId: 'NYC', bookingReference: 'ABC234' })).rejects.toThrow(
      'Request to /api/offer failed (500)',
    );
  });
});

test('a non-JSON error page gives a clear message, not a JSON parse error', async () => {
  jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response('<html>Internal Server Error</html>', { status: 500 }));
  await expect(fetchOffer({ marketId: 'NL', tripId: 'NYC', bookingReference: 'ABC234' })).rejects.toThrow(
    'Request to /api/offer failed (500)',
  );
});

test('passes the abort signal to fetch, so a superseded offer request is cancelled', async () => {
  const spy = stubFetch(200, { exchange: exchange() });
  const controller = new AbortController();
  await fetchOffer({ marketId: 'NL', tripId: 'NYC', bookingReference: 'ABC234' }, controller.signal);
  expect((spy.mock.calls[0][1] as RequestInit).signal).toBe(controller.signal);
});

describe('confirmProtection', () => {
  test('posts the full confirm input to /api/confirm', async () => {
    const spy = stubFetch(200, { exchange: exchange({ label: 'Confirm offer' }) });
    const input = {
      marketId: 'NL' as const,
      tripId: 'NYC' as const,
      bookingReference: 'ABC234',
      offerId: UUID_A,
      quoteIds: [UUID_B],
      idempotencyKey: UUID_C,
      paymentReference: 'PSP123',
      totalPrice: 162.22,
      simulate: 'confirm-down' as const,
    };
    const result = await confirmProtection(input);
    expect(result.label).toBe('Confirm offer');
    expect(sent(spy)).toMatchObject({ url: '/api/confirm', body: input });
  });
});

describe('declineProtection', () => {
  test('posts the offer id to /api/opt-out', async () => {
    const spy = stubFetch(200, { exchange: exchange({ label: 'Opt out' }) });
    await declineProtection(UUID_A);
    expect(sent(spy)).toMatchObject({ url: '/api/opt-out', body: { offerId: UUID_A } });
  });
});
