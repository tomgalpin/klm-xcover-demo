// Input validation shared by the server API routes.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * XCover offer, quote and idempotency ids are UUIDs. Offer ids are placed in the URL
 * path of a request our server signs, so anything else (e.g. "../../bookings/…") must be
 * rejected; otherwise a client could steer a signed request to another endpoint.
 */
export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}
