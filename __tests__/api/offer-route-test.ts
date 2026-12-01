import { POST } from '@/app/api/offer+api';
import type { ApiExchange, OfferResponse } from '@/lib/xcover/types';

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/offer', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

const exchangeOf = async (res: Response) => ((await res.json()) as { exchange: ApiExchange<OfferResponse> }).exchange;

describe('POST /api/offer', () => {
  test.each([
    ['NL', 'EUR'],
    ['GB', 'GBP'],
    ['SE', 'SEK'],
  ])('returns a %s offer in %s (mock mode without credentials)', async (marketId, currency) => {
    const res = await post({ marketId, bookingReference: 'ABC234' });
    expect(res.status).toBe(200);
    const exchange = await exchangeOf(res);
    expect(exchange.source).toBe('mock');
    expect(exchange.response?.body.currency).toBe(currency);
  });

  test('builds the request from the server-held itinerary with the client’s PNR', async () => {
    const exchange = await exchangeOf(await post({ marketId: 'NL', bookingReference: 'ABC234' }));
    const body = exchange.request.body as { context: { booking: { reservation_number: string }; trip: { total_cost: number } } };
    expect(body.context.booking.reservation_number).toBe('ABC234');
    expect(body.context.trip.total_cost).toBe(1298);
  });

  test('ignores prices or passengers sent by the client', async () => {
    const exchange = await exchangeOf(
      await post({ marketId: 'NL', bookingReference: 'ABC234', fareTotal: 1, travellers: [] }),
    );
    expect((exchange.request.body as { context: { trip: { total_cost: number } } }).context.trip.total_cost).toBe(1298);
  });

  test('prices the chosen sample trip from the server-held itinerary', async () => {
    const exchange = await exchangeOf(await post({ marketId: 'NL', bookingReference: 'ABC234', tripId: 'BCN' }));
    const body = exchange.request.body as { context: { trip: { total_cost: number; is_return: boolean } } };
    expect(body.context.trip).toMatchObject({ total_cost: 139, is_return: false });
  });

  test('applies a valid demo fault', async () => {
    const exchange = await exchangeOf(await post({ marketId: 'GB', bookingReference: 'ABC234', simulate: 'offer-down' }));
    expect(exchange.simulated).toBe('offer-down');
    expect(exchange.response?.status).toBe(503);
  });

  test('ignores an unknown fault', async () => {
    const exchange = await exchangeOf(await post({ marketId: 'NL', bookingReference: 'ABC234', simulate: 'drop-db' }));
    expect(exchange.simulated).toBeUndefined();
    expect(exchange.ok).toBe(true);
  });

  test('answers 200 even when XCover fails, so insurance never looks like a checkout failure', async () => {
    const res = await post({ marketId: 'NL', bookingReference: 'ABC234', simulate: 'offer-down' });
    expect(res.status).toBe(200);
    expect((await exchangeOf(res)).ok).toBe(false);
  });

  test.each([
    ['an unknown market', { marketId: 'FR', bookingReference: 'ABC234' }],
    ['a missing market', { bookingReference: 'ABC234' }],
    ['a malformed PNR', { marketId: 'NL', bookingReference: 'abc' }],
    ['a missing PNR', { marketId: 'NL' }],
    ['an unknown trip', { marketId: 'NL', bookingReference: 'ABC234', tripId: 'PAR' }],
    ['invalid JSON', '{not json'],
  ])('rejects %s with 400', async (_label, body) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/marketId|bookingReference/);
  });

  test('the error lists every supported market, including Sweden', async () => {
    const res = await post({ marketId: 'FR', bookingReference: 'ABC234' });
    expect((await res.json()).error).toContain('marketId must be one of NL, GB, SE');
  });
});
