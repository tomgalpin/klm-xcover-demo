import { isBookingReference, isMarketId, isTripId } from '@/lib/booking/itinerary';
import { confirm } from '@/lib/xcover/service';
import { isUuid } from '@/lib/validation';
import { isFault } from '@/lib/xcover/simulate';

/**
 * `POST /api/confirm` returns `{ exchange }`. Call only after payment succeeds.
 *
 * Ids must be UUIDs: the offer id goes into a URL our server signs, so anything else is
 * rejected (400) before signing. The idempotency key means a retry can't create a second policy.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const valid =
    isMarketId(body?.marketId) &&
    isBookingReference(body?.bookingReference) &&
    (body?.tripId === undefined || isTripId(body.tripId)) &&
    isUuid(body?.offerId) &&
    Array.isArray(body?.quoteIds) &&
    body.quoteIds.length > 0 &&
    body.quoteIds.every(isUuid) &&
    isUuid(body?.idempotencyKey) &&
    typeof body?.paymentReference === 'string' &&
    typeof body?.totalPrice === 'number';

  if (!valid) {
    return Response.json(
      { error: 'Expected marketId, bookingReference, offerId (UUID), quoteIds[] (UUIDs), idempotencyKey (UUID), paymentReference, totalPrice' },
      { status: 400 },
    );
  }

  const fault = isFault(body.simulate) ? body.simulate : undefined;
  const exchange = await confirm({
    marketId: body.marketId,
    bookingReference: body.bookingReference,
    tripId: body.tripId,
    offerId: body.offerId,
    quoteIds: body.quoteIds,
    idempotencyKey: body.idempotencyKey,
    paymentReference: body.paymentReference,
    totalPrice: body.totalPrice,
  }, undefined, fault);
  
  return Response.json({ exchange });
}
