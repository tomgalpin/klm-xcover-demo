import { itineraryFor, MARKETS, SAMPLE_ITINERARY } from '@/lib/booking/itinerary';
import { UUID_A, UUID_B, UUID_C } from '@/test-utils/fixtures';

import { buildConfirmRequest, confirm, getOffer, optOut, type ConfirmInput } from '../service';
import type { XCoverConfig } from '../types';

const config: XCoverConfig = {
  apiKey: 'key-1234',
  secret: 'secret',
  partnerCode: 'E3CCM',
  baseUrl: 'https://api.xcover-staging.com/xcover',
  schema: 'travel-cse-interview',
};

const confirmInput: ConfirmInput = {
  marketId: 'NL',
  bookingReference: 'ABC234',
  offerId: UUID_A,
  quoteIds: [UUID_B],
  idempotencyKey: UUID_C,
  paymentReference: 'PSP123',
  totalPrice: 64.9,
};

/** Replaces global fetch for the live (credentialed) code path. */
function stubFetch(status: number, body: unknown) {
  return jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response(body === null ? null : JSON.stringify(body), { status }));
}

afterEach(() => jest.restoreAllMocks());

describe('getOffer', () => {
  test.each([
    ['NL', 'EUR'],
    ['GB', 'GBP'],
  ] as const)('in mock mode returns a %s offer in %s, labelled mock', async (marketId, currency) => {
    const exchange = await getOffer(marketId, SAMPLE_ITINERARY, null);
    expect(exchange.source).toBe('mock');
    expect(exchange.ok).toBe(true);
    expect(exchange.response!.body.currency).toBe(currency);
  });

  test('with credentials calls XCover with the schema and the itinerary', async () => {
    const fetchSpy = stubFetch(200, { id: UUID_A, currency: 'GBP', products: [] });
    const exchange = await getOffer('GB', itineraryFor('ABC234'), config);

    expect(exchange.source).toBe('live');
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.xcover-staging.com/xcover/partners/E3CCM/offers/?include_content=true&extra_fields=benefits,tax');
    const body = JSON.parse(String(init.body));
    expect(body.schema).toBe('travel-cse-interview');
    expect(body.customer.currency).toBe('GBP');
    expect(body.context.booking.reservation_number).toBe('ABC234');
  });

  test('uses the sample itinerary by default', async () => {
    const exchange = await getOffer('NL', undefined, null);
    expect((exchange.request.body as { partner: { transaction_id: string } }).partner.transaction_id).toBe(
      SAMPLE_ITINERARY.bookingReference,
    );
  });
});

describe('buildConfirmRequest', () => {
  test('insures every traveller and makes the lead traveller the policyholder', () => {
    const body = buildConfirmRequest({ ...confirmInput, marketId: 'GB', quoteIds: [UUID_A, UUID_B] });
    expect(body.quotes.map((q) => q.id)).toEqual([UUID_A, UUID_B]);
    expect(body.quotes[0].insured).toEqual([
      { first_name: 'Sanne', last_name: 'de Vries', birth_date: '1988-04-17' },
      { first_name: 'Daan', last_name: 'de Vries', birth_date: '1986-09-02' },
    ]);
    expect(body.policyholder).toEqual({
      first_name: 'Sanne',
      last_name: 'de Vries',
      email: 'sanne.devries@example.com',
      country: 'GB',
    });
  });

  test('links the policy to the PNR and sends no payment details (KLM is merchant of record)', () => {
    const body = buildConfirmRequest(confirmInput);
    expect(body.partner_transaction_id).toBe('ABC234');
    expect(body).not.toHaveProperty('payment_details');
  });

  test('insures the chosen trip\'s travellers, including children', () => {
    const body = buildConfirmRequest({ ...confirmInput, tripId: 'DXB' });
    expect(body.quotes[0].insured?.map((t) => t.first_name)).toEqual(['Emma', 'Thomas', 'Noah']);
    expect(body.policyholder.email).toBe('emma.jansen@example.com');
  });

  test('sends an empty email when the lead traveller has none', () => {
    const itinerary = itineraryFor('ABC234');
    itinerary.travellers = [{ ...itinerary.travellers[1] }];
    expect(buildConfirmRequest(confirmInput, itinerary).policyholder.email).toBe('');
  });
});

describe('confirm', () => {
  test('in mock mode returns a confirmed booking at the shown price', async () => {
    const exchange = await confirm(confirmInput, null);
    expect(exchange.source).toBe('mock');
    expect(exchange.response!.body).toMatchObject({ status: 'CONFIRMED', currency: 'EUR', total_price: 64.9 });
    expect(exchange.response!.body.id).toMatch(/^[A-Z0-9]{5}-[A-Z0-9]{5}-INS$/);
  });

  test('with credentials confirms the offer with the idempotency key', async () => {
    const fetchSpy = stubFetch(200, { id: 'WFW2V-82ZZK-INS', status: 'CONFIRMED' });
    const exchange = await confirm(confirmInput, config);
    expect(exchange.ok).toBe(true);
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`https://api.xcover-staging.com/xcover/partners/E3CCM/offers/${UUID_A}/confirm/`);
    expect((init.headers as Record<string, string>)['x-idempotency-key']).toBe(UUID_C);
  });
});

describe('optOut', () => {
  test('in mock mode returns 204', async () => {
    const exchange = await optOut(UUID_A, null);
    expect(exchange.source).toBe('mock');
    expect(exchange.response?.status).toBe(204);
  });

  test('with credentials posts to the opt-out endpoint', async () => {
    const fetchSpy = stubFetch(204, null);
    const exchange = await optOut(UUID_A, config);
    expect(exchange.ok).toBe(true);
    expect(fetchSpy.mock.calls[0][0]).toBe(`https://api.xcover-staging.com/xcover/partners/E3CCM/offers/${UUID_A}/opt_out/`);
  });
});

describe('demo faults (injected beneath the real client)', () => {
  test('offer-timeout runs the real 1.5s timeout and is labelled simulated', async () => {
    const exchange = await getOffer('NL', SAMPLE_ITINERARY, null, 'offer-timeout');
    expect(exchange).toMatchObject({ ok: false, response: null, simulated: 'offer-timeout', source: 'mock' });
    expect(exchange.error).toBe('Timed out after 1500ms');
    expect(exchange.latencyMs).toBeGreaterThanOrEqual(1400);
  });

  test('offer-down returns 503 without retrying', async () => {
    const exchange = await getOffer('GB', SAMPLE_ITINERARY, null, 'offer-down');
    expect(exchange).toMatchObject({ ok: false, attempts: 1, simulated: 'offer-down' });
    expect(exchange.response?.status).toBe(503);
  });

  test('confirm-down is retried with back-off before failing', async () => {
    const exchange = await confirm(confirmInput, null, 'confirm-down');
    expect(exchange).toMatchObject({ ok: false, attempts: 3, simulated: 'confirm-down' });
    expect(exchange.response?.status).toBe(503);
  });

  test('faults with credentials never reach XCover, but are labelled with the live source', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    const exchange = await getOffer('NL', SAMPLE_ITINERARY, config, 'offer-down');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(exchange.source).toBe('live');
    expect(exchange.simulated).toBe('offer-down');
    expect(exchange.request.url).toContain('api.xcover-staging.com');
  });

  test('a confirm fault does not affect create offer, and vice versa', async () => {
    expect((await getOffer('NL', SAMPLE_ITINERARY, null, 'confirm-down')).ok).toBe(true);
    expect((await confirm(confirmInput, null, 'offer-down')).ok).toBe(true);
  });
});

test('MARKETS used by the service cover the three demo markets', () => {
  expect(Object.keys(MARKETS)).toEqual(['NL', 'GB', 'SE']);
});
