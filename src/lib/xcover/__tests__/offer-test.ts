import { MARKETS } from '@/lib/booking/itinerary';
import { contentList } from '@/lib/format';
import { liveOffer } from '@/test-utils/fixtures';

import { contentFor, productPrice } from '../offer';
import type { OfferResponse } from '../types';

describe('live sandbox offers (fixtures)', () => {
  test('are priced in each market currency', () => {
    expect(liveOffer('NL').currency).toBe('EUR');
    expect(liveOffer('GB').currency).toBe('GBP');
    expect(liveOffer('SE').currency).toBe('SEK');
  });

  test('carry rich-text benefits that render as plain text', () => {
    const offer = liveOffer('NL');
    const benefits = contentList(contentFor(offer, offer.products[0], 0)?.benefits);
    expect(benefits.length).toBeGreaterThan(0);
    for (const benefit of benefits) expect(benefit).not.toMatch(/[<>]/);
  });
});

describe('productPrice', () => {
  test('formats from the numeric amount in the market locale, not XCover’s en-style string', () => {
    const nl = liveOffer('NL');
    expect(nl.products[0].details.finance.price.total_amount_formatted).toBe('€162.22');
    expect(productPrice(nl.products[0], MARKETS.NL)).toBe('€ 162,22');
    expect(productPrice(liveOffer('GB').products[0], MARKETS.GB)).toBe('£165.41');
    expect(productPrice(liveOffer('SE').products[0], MARKETS.SE)).toBe('1\u00a0837,55\u00a0kr');
  });
});

describe('contentFor', () => {
  const offer = liveOffer('NL');
  const product = offer.products[0];

  test('matches content by product id', () => {
    expect(contentFor(offer, product, 0)?.id).toBe(product.id);
  });

  test('falls back to product_config_id when the ids differ', () => {
    const content = contentFor(offer, { ...product, id: 'other-id' }, 5);
    expect(content?.product_config_id).toBe(product.product_config_id);
  });

  test('falls back to position when neither id matches', () => {
    const renamed = { ...product, id: 'x', product_config_id: 'y' };
    expect(contentFor(offer, renamed, 0)).toBe(offer.content!.products![0]);
    expect(contentFor(offer, renamed, 3)).toBeUndefined();
  });

  test('returns undefined when the offer has no content', () => {
    const bare: OfferResponse = { ...offer, content: undefined };
    expect(contentFor(bare, product, 0)).toBeUndefined();
  });
});
