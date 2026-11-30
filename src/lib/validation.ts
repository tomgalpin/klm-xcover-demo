/** Input validation for the server API routes. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * True if a value is a UUID, the format of XCover offer, quote and idempotency ids.
 * Offer ids go into the URL of a request our server signs, so anything else
 * (e.g. `"../../bookings/…"`) must be rejected.
 */
export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}
