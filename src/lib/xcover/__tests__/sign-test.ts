import { authHeaders, createSignature, httpDate } from '../sign';

// Expected values were generated with the Python reference code from the XCover
// authentication docs (hmac sha512 → b64encode → quote(safe='')).
const vectors = [
  {
    secret: 'test-secret-123',
    date: 'Mon, 02 Nov 2026 09:05:07 GMT',
    expected:
      'nln2BOHFv0Bq5HGkYgE2zAMranm5HwFi3TmHhOQHPzXixsympwotm6vnqYVrlUJXV%2BxD6%2FdO0EYsGguMq1D%2BRw%3D%3D',
  },
  {
    secret: 's3cr3t/+==',
    date: 'Thu, 04 Nov 2021 18:07:11 GMT',
    expected:
      'OQRbEkyfRwjnVlnxmQz%2FifId8xj4RQWyVIyHFsBBRUHR%2FdTak1K%2BqPYxHKQKqIkP0dRWRR7EECuVimDMIWilGg%3D%3D',
  },
];

describe('createSignature', () => {
  test.each(vectors)('matches the XCover Python reference for secret "$secret"', async ({ secret, date, expected }) => {
    await expect(createSignature(secret, date)).resolves.toBe(expected);
  });

  test('uses standard base64 ("+" and "/"), URL-encoded, never URL-safe base64', async () => {
    const decoded = decodeURIComponent(await createSignature(vectors[0].secret, vectors[0].date));
    expect(decoded).toMatch(/[+/]/);
    expect(decoded).not.toMatch(/[-_]/);
  });

  test('changes when the date or secret changes', async () => {
    const base = await createSignature('secret', vectors[0].date);
    await expect(createSignature('secret', vectors[1].date)).resolves.not.toBe(base);
    await expect(createSignature('other', vectors[0].date)).resolves.not.toBe(base);
  });
});

describe('httpDate', () => {
  test('is RFC 7231 GMT with a zero-padded day', () => {
    expect(httpDate(new Date(Date.UTC(2026, 10, 2, 9, 5, 7)))).toBe('Mon, 02 Nov 2026 09:05:07 GMT');
  });

  test('defaults to now', () => {
    expect(httpDate()).toMatch(/^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/);
  });
});

describe('authHeaders', () => {
  test('signs the same Date it sends, with the HTTP Signature format XCover expects', async () => {
    const headers = await authHeaders('my-key', vectors[0].secret, new Date(Date.UTC(2026, 10, 2, 9, 5, 7)));
    expect(headers).toEqual({
      'X-Api-Key': 'my-key',
      Date: vectors[0].date,
      Authorization: `Signature keyId="my-key",algorithm="hmac-sha512",signature="${vectors[0].expected}"`,
    });
  });

  test('never includes the secret', async () => {
    const headers = await authHeaders('my-key', 'super-secret-value');
    expect(JSON.stringify(headers)).not.toContain('super-secret-value');
  });
});
