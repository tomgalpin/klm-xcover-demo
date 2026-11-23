/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MARKETS, SAMPLE_ITINERARY } from '../booking/itinerary.ts';
import { readConfig } from './config.ts';
import { buildConfirmRequest, confirm, getOffer, optOut } from './service.ts';
import { buildCreateOfferRequest } from './travel-context.ts';

test('create-offer request carries the market currency, language and country', () => {
  const nl = buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS.NL);
  const gb = buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS.GB);
  assert.deepEqual([nl.customer.currency, nl.customer.language, nl.customer.country], ['EUR', 'nl', 'NL']);
  assert.deepEqual([gb.customer.currency, gb.customer.language, gb.customer.country], ['GBP', 'en', 'GB']);
  assert.equal(nl.context.number_of_travellers, 2);
  assert.equal(nl.context.trip_cost, MARKETS.NL.fareTotal);
  assert.equal(nl.partner?.transaction_id, SAMPLE_ITINERARY.bookingReference);
});

test('readConfig returns null (mock mode) unless key, secret and partner code are all set', () => {
  assert.equal(readConfig({}), null);
  assert.equal(readConfig({ XCOVER_API_KEY: 'k', XCOVER_API_SECRET: 's' }), null);
  assert.deepEqual(readConfig({ XCOVER_API_KEY: 'k', XCOVER_API_SECRET: 's', XCOVER_PARTNER_CODE: 'P' }), {
    apiKey: 'k',
    secret: 's',
    partnerCode: 'P',
    baseUrl: 'https://api.xcover.com/x',
  });
});

test('mock mode returns offers priced in each market currency, clearly labelled as mock', async () => {
  for (const [marketId, currency] of [
    ['NL', 'EUR'],
    ['GB', 'GBP'],
  ] as const) {
    const exchange = await getOffer(marketId, SAMPLE_ITINERARY, null);
    assert.equal(exchange.source, 'mock');
    assert.equal(exchange.ok, true);
    const offer = exchange.response!.body;
    assert.equal(offer.currency, currency);
    assert.ok(offer.products.length > 0);
    for (const product of offer.products) {
      assert.ok(product.details.finance.price.total_amount > 0);
    }
  }
});

test('confirm request insures every traveller and passes the Adyen payment reference', () => {
  const body = buildConfirmRequest({
    marketId: 'GB',
    offerId: 'offer-1',
    quoteIds: ['q1', 'q2'],
    idempotencyKey: '00000000-0000-4000-8000-000000000000',
    paymentReference: 'PSP123',
    totalPrice: 10,
  });
  assert.deepEqual(
    body.quotes.map((q) => q.id),
    ['q1', 'q2'],
  );
  assert.equal(body.quotes[0].insured?.length, SAMPLE_ITINERARY.travellers.length);
  assert.equal(body.policyholder.country, 'GB');
  assert.deepEqual(body.payment_details, { provider: 'adyen', transaction_id: 'PSP123' });
});

test('mock confirm returns a booking id in XCover format; mock opt-out returns 204', async () => {
  const confirmed = await confirm(
    {
      marketId: 'NL',
      offerId: 'offer-1',
      quoteIds: ['q1'],
      idempotencyKey: '00000000-0000-4000-8000-000000000000',
      paymentReference: 'PSP123',
      totalPrice: 64.9,
    },
    null,
  );
  assert.match(confirmed.response!.body.id, /^[A-Z0-9]{5}-[A-Z0-9]{5}-INS$/);
  assert.equal(confirmed.response!.body.status, 'CONFIRMED');

  const declined = await optOut('offer-1', null);
  assert.equal(declined.response?.status, 204);
  assert.equal(declined.source, 'mock');
});
