import { itineraryFor, MARKETS, SAMPLE_ITINERARY } from '@/lib/booking/itinerary';
import { isUuid } from '@/lib/validation';
import { UUID_A } from '@/test-utils/fixtures';

import { mockConfirmOffer, mockCreateOffer, mockOptOut } from '../mock';
import { buildCreateOfferRequest } from '../travel-context';
import type { ConfirmOfferRequest } from '../types';

const confirmBody: ConfirmOfferRequest = {
  quotes: [{ id: UUID_A }],
  policyholder: { first_name: 'A', last_name: 'B', email: 'a@b.nl', country: 'NL' },
};

describe('mockCreateOffer', () => {
  test.each([
    ['NL', 'EUR', [64.9, 38.94]],
    ['GB', 'GBP', [56.2, 33.72]],
    ['SE', 'SEK', [747.5, 448.5]],
  ] as const)('prices the %s offer in %s from the trip cost', async (marketId, currency, prices) => {
    const exchange = await mockCreateOffer(buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS[marketId]));
    const offer = exchange.response!.body;
    expect(offer.currency).toBe(currency);
    expect(offer.products.map((p) => p.details.finance.price.total_amount)).toEqual(prices);
  });

  test('prices scale with the trip: a cheap one-way costs less than a family long-haul', async () => {
    const price = async (tripId: 'BCN' | 'CPT') =>
      (await mockCreateOffer(buildCreateOfferRequest(itineraryFor('ABC234', tripId), MARKETS.NL))).response!.body
        .products[0].details.finance.price.total_amount;
    expect(await price('BCN')).toBe(6.95);
    expect(await price('CPT')).toBe(246);
  });

  test('like the sandbox, rejects a trip with seniors and no adult (422)', async () => {
    const exchange = await mockCreateOffer(buildCreateOfferRequest(itineraryFor('ABC234', 'LIS'), MARKETS.NL));
    expect(exchange.ok).toBe(false);
    expect(exchange.response?.status).toBe(422);
    expect(exchange.request.url).toContain('/partners/MOCK/offers/?include_content=true');
    expect(JSON.stringify(exchange.response?.body)).toContain('Policy does not cover seniors.');
    expect(JSON.stringify(exchange.response?.body)).toContain('Policy must include at least one insured adult');
  });

  test('prices a trip with no cost at zero rather than failing', async () => {
    const body = buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS.NL);
    delete (body.context as { trip: { total_cost?: number } }).trip.total_cost;
    const offer = (await mockCreateOffer(body)).response!.body;
    expect(offer.products[0].details.finance.price.total_amount).toBe(0);
  });

  test('uses UUIDs like the real API, so mock ids pass the same validation', async () => {
    const offer = (await mockCreateOffer(buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS.NL))).response!.body;
    expect(isUuid(offer.id)).toBe(true);
    for (const product of offer.products) expect(isUuid(product.id)).toBe(true);
  });

  test('pairs every product with content that has the same id', async () => {
    const offer = (await mockCreateOffer(buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS.NL))).response!.body;
    expect(offer.content?.products?.map((c) => c.id)).toEqual(offer.products.map((p) => p.id));
    expect(offer.content?.positive_cta).toBeTruthy();
    expect(offer.content?.negative_cta).toBeTruthy();
  });

  test('covers the trip dates from the request context', async () => {
    const offer = (await mockCreateOffer(buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS.NL))).response!.body;
    expect(offer.products[0].details.start_date).toBe(SAMPLE_ITINERARY.outbound.departure);
    expect(offer.products[0].details.end_date).toBe(SAMPLE_ITINERARY.inbound!.arrival);
  });

  test('is labelled as mock and states that no request was sent', async () => {
    const body = buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS.NL);
    const exchange = await mockCreateOffer(body);
    expect(exchange).toMatchObject({ source: 'mock', ok: true, attempts: 1, label: 'Create offer' });
    expect(exchange.request.url).toBe(
      'https://api.xcover.com/x/partners/MOCK/offers/?include_content=true&extra_fields=benefits,tax',
    );
    expect(exchange.request.headers.note).toMatch(/no request was sent/);
    expect(exchange.request.body).toBe(body);
    expect(exchange.latencyMs).toBeGreaterThanOrEqual(100);
  });
});

describe('mockConfirmOffer', () => {
  test('returns a confirmed booking in XCover id format, formatted in the market currency', async () => {
    const eur = (await mockConfirmOffer(UUID_A, confirmBody, 'EUR', 64.9)).response!.body;
    expect(eur.id).toMatch(/^[A-Z0-9]{5}-[A-Z0-9]{5}-INS$/);
    expect(eur).toMatchObject({ status: 'CONFIRMED', currency: 'EUR', total_price: 64.9 });
    expect(eur.total_price_formatted).toBe('€ 64,90');
    expect(eur.coi?.url).toBeTruthy();
    expect(eur.fnol_link).toMatch(/claims\/fnol/);

    const gbp = (await mockConfirmOffer(UUID_A, confirmBody, 'GBP', 56.4)).response!.body;
    expect(gbp.total_price_formatted).toBe('£56.40');

    const sek = (await mockConfirmOffer(UUID_A, confirmBody, 'SEK', 747.5)).response!.body;
    expect(sek.total_price_formatted).toBe('747,50\u00a0kr');
  });

  test('records the confirm path and body', async () => {
    const exchange = await mockConfirmOffer(UUID_A, confirmBody, 'EUR', 1);
    expect(exchange.request.url).toBe(`https://api.xcover.com/x/partners/MOCK/offers/${UUID_A}/confirm/`);
    expect(exchange.request.body).toBe(confirmBody);
    expect(exchange.label).toBe('Confirm offer');
  });
});

describe('mockOptOut', () => {
  test('returns 204 with no body', async () => {
    const exchange = await mockOptOut(UUID_A);
    expect(exchange).toMatchObject({ ok: true, source: 'mock', label: 'Opt out' });
    expect(exchange.response).toEqual({ status: 204, body: null });
    expect(exchange.request.body).toBeUndefined();
    expect(exchange.request.url).toBe(`https://api.xcover.com/x/partners/MOCK/offers/${UUID_A}/opt_out/`);
  });
});
