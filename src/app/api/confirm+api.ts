import { isBookingReference, isMarketId } from '@/lib/booking/itinerary';
import { confirm } from '@/lib/xcover/service';
import { isFault } from '@/lib/xcover/simulate';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// POST { marketId, offerId, quoteIds, idempotencyKey, paymentReference, totalPrice } → { exchange }
// Called only after payment succeeds. The client generates the idempotency key once per
// checkout attempt, so a double-tap or retry can never create a second policy.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const valid =
    isMarketId(body?.marketId) &&
    isBookingReference(body?.bookingReference) &&
    typeof body?.offerId === 'string' &&
    Array.isArray(body?.quoteIds) &&
    body.quoteIds.length > 0 &&
    body.quoteIds.every((id: unknown) => typeof id === 'string') &&
    typeof body?.idempotencyKey === 'string' &&
    UUID.test(body.idempotencyKey) &&
    typeof body?.paymentReference === 'string' &&
    typeof body?.totalPrice === 'number';
  if (!valid) {
    return Response.json(
      { error: 'Expected marketId, bookingReference, offerId, quoteIds[], idempotencyKey (UUID), paymentReference, totalPrice' },
      { status: 400 },
    );
  }
  const fault = isFault(body.simulate) ? body.simulate : undefined;
  const exchange = await confirm({
    marketId: body.marketId,
    bookingReference: body.bookingReference,
    offerId: body.offerId,
    quoteIds: body.quoteIds,
    idempotencyKey: body.idempotencyKey,
    paymentReference: body.paymentReference,
    totalPrice: body.totalPrice,
  }, undefined, fault);
  return Response.json({ exchange });
}
