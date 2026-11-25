// Live smoke test against the XCover API from the command line.
// Usage: npm run smoke -- [NL|GB]
import { MARKETS, SAMPLE_ITINERARY, type MarketId } from '../src/lib/booking/itinerary.ts';
import { createOffer } from '../src/lib/xcover/client.ts';
import { readConfig } from '../src/lib/xcover/config.ts';
import { buildCreateOfferRequest } from '../src/lib/xcover/travel-context.ts';

const config = readConfig();
if (!config) {
  console.error('Missing XCOVER_* env vars (expected in .env.local)');
  process.exit(1);
}
const marketId = (process.argv[2] ?? 'NL') as MarketId;
const body = buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS[marketId], config.schema);
const exchange = await createOffer(config, body, { timeoutMs: 10000 });
console.log(JSON.stringify(exchange, null, 2));
