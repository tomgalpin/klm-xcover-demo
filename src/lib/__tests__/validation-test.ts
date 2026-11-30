import { isUuid } from '../validation';

describe('isUuid', () => {
  test.each([
    'da7c3487-d758-4335-abef-105bc157d748',
    'DA7C3487-D758-4335-ABEF-105BC157D748',
  ])('accepts %s', (value) => {
    expect(isUuid(value)).toBe(true);
  });

  test.each([
    ['a path traversal', '../../../partners/E3CCM/offers'],
    ['a UUID followed by a path', 'da7c3487-d758-4335-abef-105bc157d748/../../bookings'],
    ['a UUID with a query string', 'da7c3487-d758-4335-abef-105bc157d748?x=1'],
    ['a short id', 'offer-1'],
    ['an empty string', ''],
    ['a number', 42],
    ['null', null],
    ['undefined', undefined],
  ])('rejects %s', (_label, value) => {
    expect(isUuid(value)).toBe(false);
  });
});
