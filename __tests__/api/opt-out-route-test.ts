import { POST } from '@/app/api/opt-out+api';
import { UUID_A } from '@/test-utils/fixtures';

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/opt-out', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

describe('POST /api/opt-out', () => {
  test('records the decline (mock mode without credentials)', async () => {
    const res = await post({ offerId: UUID_A });
    expect(res.status).toBe(200);
    const { exchange } = await res.json();
    expect(exchange).toMatchObject({ ok: true, label: 'Opt out', source: 'mock' });
    expect(exchange.response.status).toBe(204);
  });

  test.each([
    ['a path traversal', { offerId: '../../../partners/E3CCM/offers' }],
    ['a short id', { offerId: 'offer-1' }],
    ['no offer id', {}],
    ['invalid JSON', '{nope'],
  ])('rejects %s with 400', async (_label, body) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('offerId must be a UUID');
  });
});
