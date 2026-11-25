import { isBookingReference, isMarketId, itineraryFor } from '@/lib/booking/itinerary';
import { getOffer } from '@/lib/xcover/service';

// POST { marketId: "NL" | "GB", bookingReference } → { exchange }
// The itinerary is held server-side (standing in for the PSS); the client only sends the market
// and the PNR, never prices or passengers.
// Always 200 when the input is valid: whether XCover answered is reported in `exchange.ok`,
// so an insurance failure never looks like a checkout failure.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isMarketId(body?.marketId) || !isBookingReference(body?.bookingReference)) {
    return Response.json({ error: 'marketId must be "NL" or "GB"; bookingReference must be a 6-char PNR' }, { status: 400 });
  }
  const exchange = await getOffer(body.marketId, itineraryFor(body.bookingReference));
  return Response.json({ exchange });
}
