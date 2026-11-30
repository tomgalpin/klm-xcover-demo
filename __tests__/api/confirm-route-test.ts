import { POST } from '@/app/api/confirm+api';
import type { ApiExchange, BookingResponse } from '@/lib/xcover/types';
import { UUID_A, UUID_B, UUID_C } from '@/test-utils/fixtures';

const valid = {
  marketId: 'NL',
  bookingReference: 'ABC234',
  offerId: UUID_A,
  quoteIds: [UUID_B],
  idempotencyKey: UUID_C,
  paymentReference: 'PSP123',
  totalPrice: 162.22,
};

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/confirm', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

const exchangeOf = async (res: Response) => ((await res.json()) as { exchange: ApiExchange<BookingResponse> }).exchange;

describe('POST /api/confirm', () => {
  test('confirms the policy (mock mode without credentials)', async () => {
    const res = await post(valid);
    expect(res.status).toBe(200);
    const exchange = await exchangeOf(res);
    expect(exchange.ok).toBe(true);
    expect(exchange.response?.body).toMatchObject({ status: 'CONFIRMED', total_price: 162.22 });
  });

  test('builds the confirm body on the server: travellers from the itinerary, PNR as partner_transaction_id', async () => {
    const exchange = await exchangeOf(await post(valid));
    expect(exchange.request.body).toMatchObject({
      quotes: [{ id: UUID_B }],
      partner_transaction_id: 'ABC234',
      policyholder: { first_name: 'Sanne', country: 'NL' },
    });
  });

  test('insures the travellers of the chosen trip', async () => {
    const exchange = await exchangeOf(await post({ ...valid, tripId: 'CPT' }));
    const body = exchange.request.body as { quotes: { insured: { first_name: string }[] }[] };
    expect(body.quotes[0].insured.map((t) => t.first_name)).toEqual(['Fleur', 'Bram', 'Mila', 'Finn']);
  });

  test('applies the confirm-down demo fault (retried, then failed)', async () => {
    const exchange = await exchangeOf(await post({ ...valid, simulate: 'confirm-down' }));
    expect(exchange).toMatchObject({ ok: false, attempts: 3, simulated: 'confirm-down' });
  });

  test.each([
    ['an unknown market', { marketId: 'FR' }],
    ['a malformed PNR', { bookingReference: 'x' }],
    ['an unknown trip', { tripId: 'PAR' }],
    ['a path-traversal offer id', { offerId: '../../../partners/E3CCM/offers' }],
    ['an offer id with a path suffix', { offerId: `${UUID_A}/../../bookings` }],
    ['no quotes', { quoteIds: [] }],
    ['quotes that are not a list', { quoteIds: UUID_B }],
    ['a non-UUID quote id', { quoteIds: [UUID_B, 'quote-1'] }],
    ['a non-UUID idempotency key', { idempotencyKey: 'abc' }],
    ['a missing payment reference', { paymentReference: undefined }],
    ['a non-numeric total', { totalPrice: '162.22' }],
  ])('rejects %s with 400 before anything is signed', async (_label, change) => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    const res = await post({ ...valid, ...change });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/Expected marketId/);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  test('rejects invalid JSON with 400', async () => {
    expect((await post('{nope')).status).toBe(400);
  });
});
