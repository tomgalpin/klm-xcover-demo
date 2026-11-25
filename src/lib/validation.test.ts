/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isUuid } from './validation.ts';

test('isUuid accepts XCover ids and rejects path-traversal attempts', () => {
  assert.equal(isUuid('da7c3487-d758-4335-abef-105bc157d748'), true);
  assert.equal(isUuid('../../../partners/E3CCM/offers'), false);
  assert.equal(isUuid('da7c3487-d758-4335-abef-105bc157d748/../../bookings'), false);
  assert.equal(isUuid('offer-1'), false);
  assert.equal(isUuid(42), false);
});
