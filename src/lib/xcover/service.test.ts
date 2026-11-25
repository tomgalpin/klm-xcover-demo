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
  const context = nl.context as {
    trip: { total_cost: number; start_date: string; end_date: string };
    booking: { reservation_number: string };
    travellers: { adults: number };
  };
  assert.equal(context.travellers.adults, 2);
  assert.equal(context.trip.total_cost, MARKETS.NL.fareTotal);
  assert.equal(context.booking.reservation_number, SAMPLE_ITINERARY.bookingReference);
  assert.ok(context.trip.start_date && context.trip.end_date);
  assert.equal(nl.partner?.transaction_id, SAMPLE_ITINERARY.bookingReference);
  // Data minimisation: no personal data before the traveller opts in.
  const serialized = JSON.stringify(nl);
  for (const t of SAMPLE_ITINERARY.travellers) {
    assert.doesNotMatch(serialized, new RegExp(t.firstName));
    if (t.email) assert.doesNotMatch(serialized, new RegExp(t.email));
  }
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

test('confirm request insures every traveller and links the policy to the PNR', () => {
  const body = buildConfirmRequest({
    marketId: 'GB',
    bookingReference: 'ABC234',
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
  assert.equal(body.partner_transaction_id, 'ABC234');
  assert.equal(body.payment_details, undefined); // XCover rejects provider "adyen"; KLM is merchant of record
});

test('mock confirm returns a booking id in XCover format; mock opt-out returns 204', async () => {
  const confirmed = await confirm(
    {
      marketId: 'NL',
      bookingReference: 'ABC234',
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

const confirmInput = {
  marketId: 'NL' as const,
  bookingReference: 'ABC234',
  offerId: 'offer-1',
  quoteIds: ['q1'],
  idempotencyKey: '00000000-0000-4000-8000-000000000000',
  paymentReference: 'PSP123',
  totalPrice: 64.9,
};

test('simulated offer timeout runs the real client timeout and is labelled', async () => {
  const exchange = await getOffer('NL', SAMPLE_ITINERARY, null, 'offer-timeout');
  assert.equal(exchange.ok, false);
  assert.equal(exchange.response, null);
  assert.match(exchange.error ?? '', /Timed out after 1500ms/);
  assert.ok(exchange.latencyMs >= 1400);
  assert.equal(exchange.simulated, 'offer-timeout');
  assert.equal(exchange.source, 'mock');
});

test('simulated offer outage returns 503 without retrying', async () => {
  const exchange = await getOffer('GB', SAMPLE_ITINERARY, null, 'offer-down');
  assert.equal(exchange.ok, false);
  assert.equal(exchange.response?.status, 503);
  assert.equal(exchange.attempts, 1);
});

test('simulated confirm outage is retried with back-off before failing', async () => {
  const exchange = await confirm(confirmInput, null, 'confirm-down');
  assert.equal(exchange.ok, false);
  assert.equal(exchange.response?.status, 503);
  assert.equal(exchange.attempts, 3);
  assert.equal(exchange.simulated, 'confirm-down');
});
