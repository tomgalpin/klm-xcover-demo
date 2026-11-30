import { UUID_A } from '@/test-utils/fixtures';

import { confirmOffer, createOffer, optOutOffer, redactHeaders } from '../client';
import type { ConfirmOfferRequest, XCoverConfig } from '../types';

const config: XCoverConfig = {
  apiKey: 'key-ABCD1234',
  secret: 'super-secret',
  partnerCode: 'KLMTEST',
  baseUrl: 'https://api.xcover.com/x/',
};

type Captured = { url: string; init: RequestInit };
type Reply = { status: number; body?: unknown; raw?: string } | Error;

/** A fetch that replays the given replies in order (the last one repeats). */
function fakeFetch(replies: Reply[], captured: Captured[] = []) {
  let i = 0;
  return (async (url: string | URL | Request, init?: RequestInit) => {
    captured.push({ url: String(url), init: init ?? {} });
    const reply = replies[Math.min(i++, replies.length - 1)];
    if (reply instanceof Error) throw reply;
    const text = reply.raw ?? (reply.body === undefined ? null : JSON.stringify(reply.body));
    return new Response(text, { status: reply.status });
  }) as typeof fetch;
}

/** A fetch that never answers; only the abort signal ends it. */
const hangingFetch = ((_url: string, init?: RequestInit) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
  })) as typeof fetch;

const noSleep = jest.fn(async () => {});
const headersOf = (c: Captured) => c.init.headers as Record<string, string>;
const offerBody = { customer: { currency: 'EUR', language: 'nl', country: 'NL' }, context: {} };
const confirmBody: ConfirmOfferRequest = {
  quotes: [{ id: UUID_A }],
  policyholder: { first_name: 'A', last_name: 'B', email: 'a@b.nl', country: 'NL' },
};

beforeEach(() => noSleep.mockClear());

describe('createOffer', () => {
  test('posts the body to the partner offers path with signed headers', async () => {
    const captured: Captured[] = [];
    const result = await createOffer(config, offerBody, {
      fetchFn: fakeFetch([{ status: 200, body: { id: 'offer-1', currency: 'EUR', products: [] } }], captured),
    });

    expect(result.ok).toBe(true);
    expect(result.label).toBe('Create offer');
    expect(result.source).toBe('live');
    expect(result.attempts).toBe(1);
    expect(captured[0].url).toBe(
      'https://api.xcover.com/x/partners/KLMTEST/offers/?include_content=true&extra_fields=benefits,tax',
    );
    expect(captured[0].init.method).toBe('POST');
    expect(JSON.parse(String(captured[0].init.body))).toEqual(offerBody);
    const sent = headersOf(captured[0]);
    expect(sent['X-Api-Key']).toBe('key-ABCD1234');
    expect(sent.Authorization).toMatch(/^Signature keyId="key-ABCD1234",algorithm="hmac-sha512",signature="[^"]+"$/);
    expect(sent['X-API-Error-Version']).toBe('v2');
    expect(sent['Content-Type']).toBe('application/json');
    expect(sent['x-idempotency-key']).toBeUndefined();
  });

  test('reports a non-2xx answer as a failed exchange with the parsed error body', async () => {
    const result = await createOffer(config, offerBody, {
      fetchFn: fakeFetch([{ status: 422, body: { type: 'validation_error' } }]),
    });
    expect(result.ok).toBe(false);
    expect(result.error).toBe('HTTP 422');
    expect(result.response).toEqual({ status: 422, body: { type: 'validation_error' } });
  });

  test('keeps a non-JSON body (e.g. a gateway error page) as raw text', async () => {
    const result = await createOffer(config, offerBody, {
      fetchFn: fakeFetch([{ status: 502, raw: '<html>Bad gateway</html>' }]),
    });
    expect(result.response?.body).toBe('<html>Bad gateway</html>');
  });

  test('is never retried, even on a retryable status, so checkout is not held up', async () => {
    const captured: Captured[] = [];
    const result = await createOffer(config, offerBody, {
      fetchFn: fakeFetch([{ status: 503 }, { status: 200, body: {} }], captured),
      sleep: noSleep,
    });
    expect(captured).toHaveLength(1);
    expect(result.ok).toBe(false);
  });

  test('times out instead of blocking checkout', async () => {
    const result = await createOffer(config, offerBody, { fetchFn: hangingFetch, timeoutMs: 50 });
    expect(result.ok).toBe(false);
    expect(result.response).toBeNull();
    expect(result.error).toBe('Timed out after 50ms');
    expect(result.latencyMs).toBeGreaterThanOrEqual(40);
  });

  test('reports a network error', async () => {
    const result = await createOffer(config, offerBody, { fetchFn: fakeFetch([new TypeError('fetch failed')]) });
    expect(result.ok).toBe(false);
    expect(result.response).toBeNull();
    expect(result.error).toBe('TypeError: fetch failed');
  });
});

describe('confirmOffer', () => {
  test('sends the idempotency key to the URL-encoded confirm path', async () => {
    const captured: Captured[] = [];
    const result = await confirmOffer(config, UUID_A, confirmBody, 'idem-123', {
      fetchFn: fakeFetch([{ status: 200, body: { id: 'ABCDE-FGHIJ-INS', status: 'CONFIRMED' } }], captured),
    });
    expect(result.ok).toBe(true);
    expect(result.label).toBe('Confirm offer');
    expect(captured[0].url).toBe(`https://api.xcover.com/x/partners/KLMTEST/offers/${UUID_A}/confirm/`);
    expect(headersOf(captured[0])['x-idempotency-key']).toBe('idem-123');
    expect(JSON.parse(String(captured[0].init.body))).toEqual(confirmBody);
  });

  test('treats 409 (duplicate idempotent request) as success', async () => {
    const result = await confirmOffer(config, UUID_A, confirmBody, 'idem-123', {
      fetchFn: fakeFetch([{ status: 409, body: { id: 'ABCDE-FGHIJ-INS', status: 'CONFIRMED' } }]),
      sleep: noSleep,
    });
    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
  });

  test('retries 423 and 429 with back-off, fresh signatures and the same idempotency key', async () => {
    const captured: Captured[] = [];
    const result = await confirmOffer(config, UUID_A, confirmBody, 'idem-123', {
      fetchFn: fakeFetch([{ status: 423 }, { status: 429 }, { status: 200, body: { id: 'X-INS' } }], captured),
      sleep: noSleep,
    });
    expect(result.ok).toBe(true);
    expect(result.attempts).toBe(3);
    expect(noSleep.mock.calls).toEqual([[250], [500]]);
    for (const c of captured) {
      expect(headersOf(c)['x-idempotency-key']).toBe('idem-123');
      expect(headersOf(c).Authorization).toMatch(/signature="[^"]+"/);
    }
  });

  test('gives up after the retries are exhausted and returns the last answer', async () => {
    const captured: Captured[] = [];
    const result = await confirmOffer(config, UUID_A, confirmBody, 'idem-123', {
      fetchFn: fakeFetch([{ status: 503, body: { type: 'service_unavailable' } }], captured),
      sleep: noSleep,
    });
    expect(captured).toHaveLength(3);
    expect(result.ok).toBe(false);
    expect(result.attempts).toBe(3);
    expect(result.response?.status).toBe(503);
    expect(result.error).toBe('HTTP 503');
  });

  test('does not retry a validation error', async () => {
    const captured: Captured[] = [];
    await confirmOffer(config, UUID_A, confirmBody, 'idem-123', {
      fetchFn: fakeFetch([{ status: 422, body: {} }], captured),
      sleep: noSleep,
    });
    expect(captured).toHaveLength(1);
  });

  test('retries a network error, then reports it', async () => {
    const captured: Captured[] = [];
    const result = await confirmOffer(config, UUID_A, confirmBody, 'idem-123', {
      fetchFn: fakeFetch([new TypeError('fetch failed')], captured),
      sleep: noSleep,
    });
    expect(captured).toHaveLength(3);
    expect(result.ok).toBe(false);
    expect(result.response).toBeNull();
    expect(result.error).toBe('TypeError: fetch failed');
  });

  test('retries a timeout with the same idempotency key (XCover may have created the policy)', async () => {
    const captured: Captured[] = [];
    let call = 0;
    const slowThenOk = ((url: string, init?: RequestInit) => {
      captured.push({ url, init: init ?? {} });
      return call++ === 0
        ? hangingFetch(url, init)
        : Promise.resolve(new Response(JSON.stringify({ id: 'ABCDE-FGHIJ-INS' }), { status: 409 }));
    }) as typeof fetch;
    const result = await confirmOffer(config, UUID_A, confirmBody, 'idem-123', {
      fetchFn: slowThenOk,
      timeoutMs: 30,
      sleep: noSleep,
    });
    expect(result.ok).toBe(true);
    expect(result.attempts).toBe(2);
    expect(captured.map((c) => headersOf(c)['x-idempotency-key'])).toEqual(['idem-123', 'idem-123']);
  });

  test('reports a timeout when every attempt times out', async () => {
    const result = await confirmOffer(config, UUID_A, confirmBody, 'idem-123', {
      fetchFn: hangingFetch,
      timeoutMs: 30,
      sleep: noSleep,
    });
    expect(result.attempts).toBe(3);
    expect(result.response).toBeNull();
    expect(result.error).toBe('Timed out after 30ms');
  });

  test('URL-encodes the offer id so it cannot change the request path', async () => {
    const captured: Captured[] = [];
    await confirmOffer(config, '../../bookings/X', confirmBody, 'idem', {
      fetchFn: fakeFetch([{ status: 404, body: {} }], captured),
    });
    expect(captured[0].url).toBe('https://api.xcover.com/x/partners/KLMTEST/offers/..%2F..%2Fbookings%2FX/confirm/');
  });
});

describe('optOutOffer', () => {
  test('handles 204 No Content', async () => {
    const captured: Captured[] = [];
    const result = await optOutOffer(config, UUID_A, { fetchFn: fakeFetch([{ status: 204 }], captured) });
    expect(result.ok).toBe(true);
    expect(result.label).toBe('Opt out');
    expect(result.response).toEqual({ status: 204, body: null });
    expect(captured[0].url).toBe(`https://api.xcover.com/x/partners/KLMTEST/offers/${UUID_A}/opt_out/`);
    expect(captured[0].init.body).toBeUndefined();
  });

  test('retries once', async () => {
    const captured: Captured[] = [];
    const result = await optOutOffer(config, UUID_A, {
      fetchFn: fakeFetch([{ status: 503 }, { status: 204 }], captured),
      sleep: noSleep,
    });
    expect(captured).toHaveLength(2);
    expect(result.ok).toBe(true);
  });
});

describe('exchanges shown to the client', () => {
  test('never contain the secret, the signature or the full API key', async () => {
    const result = await createOffer(config, offerBody, {
      fetchFn: fakeFetch([{ status: 200, body: { id: 'o', currency: 'EUR', products: [] } }]),
    });
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain('super-secret');
    expect(serialized).not.toContain('key-ABCD1234');
    expect(result.request.headers.Authorization).toBe(
      'Signature keyId="••••1234",algorithm="hmac-sha512",signature="[redacted]"',
    );
    expect(result.request.headers['X-Api-Key']).toBe('••••1234');
  });

  test('are redacted even when the request fails before any response', async () => {
    const result = await createOffer(config, offerBody, { fetchFn: hangingFetch, timeoutMs: 10 });
    expect(JSON.stringify(result)).not.toContain('key-ABCD1234');
    expect(result.request.headers.Authorization).toContain('[redacted]');
  });
});

describe('redactHeaders', () => {
  test('leaves non-sensitive headers untouched and does not mutate its input', () => {
    const input = { Date: 'Mon, 02 Nov 2026 09:05:07 GMT', 'Content-Type': 'application/json' };
    expect(redactHeaders(input)).toEqual(input);
    const signed = { 'X-Api-Key': 'abcdefgh', Authorization: 'Signature keyId="abcdefgh",signature="sig"' };
    redactHeaders(signed);
    expect(signed['X-Api-Key']).toBe('abcdefgh');
  });

  test('redacts an Authorization header even without an API key header', () => {
    expect(redactHeaders({ Authorization: 'Signature keyId="k",signature="s"' }).Authorization).toBe(
      'Signature keyId="••••",signature="[redacted]"',
    );
  });
});
