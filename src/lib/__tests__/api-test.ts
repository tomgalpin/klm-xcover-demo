import { exchange, UUID_A, UUID_B, UUID_C } from '@/test-utils/fixtures';

import { API_TIMEOUTS, confirmProtection, declineProtection, fetchOffer } from '../api';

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

/** A fetch that only settles when its signal aborts (a hung server). Like real fetch, an already-aborted signal rejects at once. */
function hangingFetch() {
  return jest.spyOn(globalThis, 'fetch').mockImplementation(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        if (init?.signal?.aborted) return reject(init.signal.reason);
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      }),
  );
}

describe('cancelling and timeouts (our own server must never block checkout)', () => {
  afterEach(() => jest.useRealTimers());

  test('the caller can cancel a superseded offer request', async () => {
    hangingFetch();
    const controller = new AbortController();
    const pending = fetchOffer({ marketId: 'NL', tripId: 'NYC', bookingReference: 'ABC234' }, controller.signal);
    controller.abort(new Error('superseded'));
    await expect(pending).rejects.toThrow('superseded');
  });

  test('an already-cancelled signal cancels at once', async () => {
    hangingFetch();
    const controller = new AbortController();
    controller.abort(new Error('gone'));
    await expect(fetchOffer({ marketId: 'NL', tripId: 'NYC', bookingReference: 'ABC234' }, controller.signal)).rejects.toThrow(
      'gone',
    );
  });

  test.each([
    ['the offer', () => fetchOffer({ marketId: 'NL', tripId: 'NYC', bookingReference: 'ABC234' }), '/api/offer', API_TIMEOUTS.offer],
    ['opt-out', () => declineProtection(UUID_A), '/api/opt-out', API_TIMEOUTS.optOut],
    [
      'confirm',
      () =>
        confirmProtection({
          marketId: 'NL',
          tripId: 'NYC',
          bookingReference: 'ABC234',
          offerId: UUID_A,
          quoteIds: [UUID_B],
          idempotencyKey: UUID_C,
          paymentReference: 'PSP123',
          totalPrice: 1,
        }),
      '/api/confirm',
      API_TIMEOUTS.confirm,
    ],
  ] as const)('a hung server: %s request times out', async (_label, call, path, timeoutMs) => {
    jest.useFakeTimers();
    hangingFetch();
    const pending = call();
    jest.advanceTimersByTime(timeoutMs - 1);
    let settled = false;
    pending.catch(() => {}).finally(() => (settled = true));
    await Promise.resolve();
    expect(settled).toBe(false);
    jest.advanceTimersByTime(1);
    await expect(pending).rejects.toThrow(`Request to ${path} timed out after ${timeoutMs}ms`);
  });

  test('each timeout outlasts the server\'s worst case (XCover timeouts plus retries and back-off)', () => {
    expect(API_TIMEOUTS.offer).toBe(3_000);
    expect(API_TIMEOUTS.offer).toBeGreaterThan(1_500); // 1 attempt × 1.5s
    expect(API_TIMEOUTS.confirm).toBeGreaterThan(3 * 5_000 + 250 + 500); // 3 attempts × 5s + back-off
    expect(API_TIMEOUTS.optOut).toBeGreaterThan(2 * 3_000 + 250); // 2 attempts × 3s + back-off
  });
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
