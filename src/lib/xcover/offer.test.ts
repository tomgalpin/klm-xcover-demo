/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { MARKETS } from '../booking/itinerary.ts';
import { contentList, stripHtml } from '../format.ts';
import { contentFor, productPrice } from './offer.ts';
import type { ApiExchange, OfferResponse } from './types.ts';

// Real responses captured from the XCover sandbox (npm run smoke -- NL|GB).
function fixture(market: 'NL' | 'GB'): OfferResponse {
  const url = new URL(`./fixtures/offer-${market}.json`, import.meta.url);
  return (JSON.parse(readFileSync(url, 'utf8')) as ApiExchange<OfferResponse>).response!.body;
}

test('live offers are priced in each market currency', () => {
  assert.equal(fixture('NL').currency, 'EUR');
  assert.equal(fixture('GB').currency, 'GBP');
  // Formatted in the market locale, consistent with the rest of the checkout.
  assert.equal(productPrice(fixture('NL').products[0], MARKETS.NL), '€\u00a0162,22');
  assert.equal(productPrice(fixture('GB').products[0], MARKETS.GB), '£165.41');
});

test('each live product has matching content (by id, falling back to product_config_id)', () => {
  const offer = fixture('NL');
  const product = offer.products[0];
  assert.equal(contentFor(offer, product, 0)?.id, product.id);
  assert.ok(contentFor(offer, product, 0)?.title);

  const renamed = { ...product, id: 'some-other-id' };
  assert.equal(contentFor(offer, renamed, 5)?.product_config_id, product.product_config_id);
});

test('rich-text benefits render as plain text', () => {
  const offer = fixture('NL');
  const benefits = contentList(contentFor(offer, offer.products[0], 0)?.benefits);
  assert.ok(benefits.length > 0);
  for (const benefit of benefits) assert.doesNotMatch(benefit, /[<>]/);
  assert.equal(stripHtml('<p data-block-key="x">Up to &amp; incl.</p><p></p>'), 'Up to & incl.');
});
