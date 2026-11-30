import { isBookingReference, isMarketId, itineraryFor } from '@/lib/booking/itinerary';
import { getOffer } from '@/lib/xcover/service';
import { isFault } from '@/lib/xcover/simulate';

/**
 * `POST /api/offer` with `{ marketId, bookingReference, simulate? }` returns `{ exchange }`.
 *
 * Gets an insurance offer for the booking. The itinerary stays on the server (standing in
 * for the PSS), so the client can't change prices or passengers. Answers 200 even if XCover
 * fails (see `exchange.ok`), so insurance never looks like a checkout failure; 400 on bad input.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isMarketId(body?.marketId) || !isBookingReference(body?.bookingReference)) {
    return Response.json({ error: 'marketId must be "NL" or "GB"; bookingReference must be a 6-char PNR' }, { status: 400 });
  }
  const fault = isFault(body.simulate) ? body.simulate : undefined;
  const exchange = await getOffer(body.marketId, itineraryFor(body.bookingReference), undefined, fault);
  return Response.json({ exchange });
}
