import { isBookingReference, isMarketId, isTripId, itineraryFor, MARKET_IDS } from '@/lib/booking/itinerary';
import { getOffer } from '@/lib/xcover/service';
import { isFault } from '@/lib/xcover/simulate';

/**
 * `POST /api/offer` with `{ marketId, bookingReference, tripId?, simulate? }` returns `{ exchange }`.
 *
 * Gets an insurance offer for the booking. The itinerary stays on the server (standing in
 * for the PSS), so the client can't change prices or passengers. Answers 200 even if XCover
 * fails (see `exchange.ok`), so insurance never looks like a checkout failure; 400 on bad input.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const tripOk = body?.tripId === undefined || isTripId(body.tripId);

  if (!isMarketId(body?.marketId) || !isBookingReference(body?.bookingReference) || !tripOk) {
    return Response.json(
      {
        // Built from the market list, so it stays right when a market is added.
        error: `marketId must be one of ${MARKET_IDS.join(', ')}; bookingReference must be a 6-char PNR; tripId must be a sample trip`,
      },
      { status: 400 },
    );
  }

  const fault = isFault(body.simulate) ? body.simulate : undefined;
  const exchange = await getOffer(body.marketId, itineraryFor(body.bookingReference, body.tripId), undefined, fault);
  
  return Response.json({ exchange });
}
