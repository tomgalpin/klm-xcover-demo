/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { confirmOffer, createOffer, optOutOffer, redactHeaders } from './client.ts';
import type { XCoverConfig } from './types.ts';

const config: XCoverConfig = {
  apiKey: 'key-ABCD1234',
  secret: 'super-secret',
  partnerCode: 'KLMTEST',
  baseUrl: 'https://api.xcover.com/x/',
};

type Captured = { url: string; init: RequestInit };

function fakeFetch(responses: { status: number; body?: unknown }[], captured: Captured[] = []) {
  let i = 0;
  const fn = async (url: string | URL | Request, init?: RequestInit) => {
    captured.push({ url: String(url), init: init ?? {} });
    const { status, body } = responses[Math.min(i++, responses.length - 1)];
    return new Response(body === undefined ? null : JSON.stringify(body), { status });
  };
  return fn as typeof fetch;
}

const noSleep = async () => {};
const offerBody = { customer: { currency: 'EUR', language: 'nl', country: 'NL' }, context: {} };

test('createOffer posts to the partner offers path with signed headers', async () => {
  const captured: Captured[] = [];
  const result = await createOffer(config, offerBody, {
    fetchFn: fakeFetch([{ status: 200, body: { id: 'offer-1', currency: 'EUR', products: [] } }], captured),
  });

  assert.equal(result.ok, true);
  assert.equal(
    captured[0].url,
    'https://api.xcover.com/x/partners/KLMTEST/offers/?include_content=true&extra_fields=benefits,tax',
  );
  const sent = captured[0].init.headers as Record<string, string>;
  assert.equal(sent['X-Api-Key'], 'key-ABCD1234');
  assert.match(sent.Authorization, /^Signature keyId="key-ABCD1234",algorithm="hmac-sha512",signature="[^"]+"$/);
  assert.equal(sent['X-API-Error-Version'], 'v2');
  assert.deepEqual(JSON.parse(String(captured[0].init.body)), offerBody);
});

test('exchanges shown to the client never contain the secret, signature or full API key', async () => {
  const result = await createOffer(config, offerBody, {
    fetchFn: fakeFetch([{ status: 200, body: { id: 'o', currency: 'EUR', products: [] } }]),
  });
  const serialized = JSON.stringify(result);
  assert.doesNotMatch(serialized, /super-secret/);
  assert.doesNotMatch(serialized, /key-ABCD1234/);
  assert.match(result.request.headers.Authorization, /signature="\[redacted\]"/);
  assert.equal(result.request.headers['X-Api-Key'], '••••1234');
});

test('confirmOffer sends the idempotency key and treats 409 (duplicate) as success', async () => {
  const captured: Captured[] = [];
  const result = await confirmOffer(
    config,
    'offer-1',
    { quotes: [{ id: 'q1' }], policyholder: { first_name: 'A', last_name: 'B', email: 'a@b.nl', country: 'NL' } },
    'idem-123',
    { fetchFn: fakeFetch([{ status: 409, body: { id: 'ABCDE-FGHIJ-INS', status: 'CONFIRMED' } }], captured), sleep: noSleep },
  );
  assert.equal(result.ok, true);
  assert.equal((captured[0].init.headers as Record<string, string>)['x-idempotency-key'], 'idem-123');
  assert.equal(captured[0].url, 'https://api.xcover.com/x/partners/KLMTEST/offers/offer-1/confirm/');
});

test('confirmOffer retries 423/429 with the same idempotency key, then succeeds', async () => {
  const captured: Captured[] = [];
  const result = await confirmOffer(
    config,
    'offer-1',
    { quotes: [{ id: 'q1' }], policyholder: { first_name: 'A', last_name: 'B', email: 'a@b.nl', country: 'NL' } },
    'idem-123',
    {
      fetchFn: fakeFetch([{ status: 423 }, { status: 429 }, { status: 200, body: { id: 'X-INS' } }], captured),
      sleep: noSleep,
    },
  );
  assert.equal(result.ok, true);
  assert.equal(result.attempts, 3);
  // Same idempotency key on every attempt.
  for (const c of captured) {
    assert.equal((c.init.headers as Record<string, string>)['x-idempotency-key'], 'idem-123');
  }
});

test('createOffer times out instead of blocking checkout', async () => {
  const hanging = ((_url: string, init?: RequestInit) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
    })) as typeof fetch;

  const result = await createOffer(config, offerBody, { fetchFn: hanging, timeoutMs: 50 });
  assert.equal(result.ok, false);
  assert.equal(result.response, null);
  assert.match(result.error ?? '', /Timed out after 50ms/);
});

test('optOutOffer handles 204 No Content', async () => {
  const result = await optOutOffer(config, 'offer-1', { fetchFn: fakeFetch([{ status: 204 }]) });
  assert.equal(result.ok, true);
  assert.equal(result.response?.status, 204);
  assert.equal(result.response?.body, null);
});

test('redactHeaders leaves non-sensitive headers untouched', () => {
  const out = redactHeaders({ Date: 'Mon, 02 Nov 2026 09:05:07 GMT', 'Content-Type': 'application/json' });
  assert.deepEqual(out, { Date: 'Mon, 02 Nov 2026 09:05:07 GMT', 'Content-Type': 'application/json' });
});
