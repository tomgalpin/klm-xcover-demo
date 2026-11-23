/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { authHeaders, createSignature, httpDate } from './sign.ts';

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

test('signature matches the XCover Python reference implementation', async () => {
  for (const { secret, date, expected } of vectors) {
    assert.equal(await createSignature(secret, date), expected);
  }
});

test('signature uses standard base64 (URL-encoded "+" and "/"), not URL-safe base64', async () => {
  const signature = await createSignature(vectors[0].secret, vectors[0].date);
  const decoded = decodeURIComponent(signature);
  assert.match(decoded, /[+/]/);
  assert.doesNotMatch(decoded, /[-_]/);
});

test('httpDate zero-pads the day and uses GMT', () => {
  assert.equal(httpDate(new Date(Date.UTC(2026, 10, 2, 9, 5, 7))), 'Mon, 02 Nov 2026 09:05:07 GMT');
});

test('authHeaders signs the same date it sends', async () => {
  const now = new Date(Date.UTC(2026, 10, 2, 9, 5, 7));
  const headers = await authHeaders('my-key', vectors[0].secret, now);
  assert.equal(headers['X-Api-Key'], 'my-key');
  assert.equal(headers.Date, vectors[0].date);
  assert.equal(
    headers.Authorization,
    `Signature keyId="my-key",algorithm="hmac-sha512",signature="${vectors[0].expected}"`,
  );
});
