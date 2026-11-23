import { isMarketId } from '@/lib/booking/itinerary';
import { getOffer } from '@/lib/xcover/service';

// POST { marketId: "NL" | "GB" } → { exchange }
// The itinerary is held server-side (standing in for the PSS); the client only picks the market.
// Always 200 when the input is valid: whether XCover answered is reported in `exchange.ok`,
// so an insurance failure never looks like a checkout failure.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isMarketId(body?.marketId)) {
    return Response.json({ error: 'marketId must be "NL" or "GB"' }, { status: 400 });
  }
  const exchange = await getOffer(body.marketId);
  return Response.json({ exchange });
}
