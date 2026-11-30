/**
 * The XCover operations the checkout needs, used by the server API routes.
 * Calls the live API when credentials are configured, otherwise labelled mock mode.
 */

import { itineraryFor, MARKETS, SAMPLE_ITINERARY, type Itinerary, type MarketId, type TripId } from '../booking/itinerary.ts';
import { confirmOffer, createOffer, optOutOffer } from './client.ts';
import { readConfig } from './config.ts';
import { mockConfirmOffer, mockCreateOffer, mockOptOut } from './mock.ts';
import { faultFetch, type Fault } from './simulate.ts';
import { buildCreateOfferRequest } from './travel-context.ts';
import type { ApiExchange, ConfirmOfferRequest, XCoverConfig } from './types.ts';

/** What the checkout sends to confirm a policy. */
export type ConfirmInput = {
  marketId: MarketId;
  /** The PNR. XCover allows one policy per PNR. */
  bookingReference: string;
  /** Which sample trip (New York by default); sets the travellers to insure. */
  tripId?: TripId;
  offerId: string;
  /** The quote ids the traveller chose. */
  quoteIds: string[];
  /** One UUID per checkout attempt; makes retries safe. */
  idempotencyKey: string;
  /** Adyen pspReference from the (simulated) payment; stays on KLM's side. */
  paymentReference: string;
  /** Premium shown to the traveller; only used to build mock responses. */
  totalPrice: number;
};

// Used only when a demo fault is injected without credentials: the request never leaves
// the server (the fault replaces fetch), but it still runs through the real client.
const OFFLINE_CONFIG: XCoverConfig = {
  apiKey: 'mock',
  secret: 'mock',
  partnerCode: 'MOCK',
  baseUrl: 'https://api.xcover.com/x',
};

async function withFault<T>(
  fault: Fault,
  config: XCoverConfig | null,
  run: (config: XCoverConfig, fetchFn: typeof fetch) => Promise<ApiExchange<T>>,
): Promise<ApiExchange<T>> {
  const exchange = await run(config ?? OFFLINE_CONFIG, faultFetch(fault));
  return { ...exchange, source: config ? 'live' : 'mock', simulated: fault };
}

/** Gets an insurance offer for the itinerary in the market's currency and language. */
export function getOffer(
  marketId: MarketId,
  itinerary: Itinerary = SAMPLE_ITINERARY,
  config: XCoverConfig | null = readConfig(),
  fault?: Fault,
) {
  const body = buildCreateOfferRequest(itinerary, MARKETS[marketId], config?.schema);
  if (fault === 'offer-timeout' || fault === 'offer-down') {
    return withFault(fault, config, (c, fetchFn) => createOffer(c, body, { fetchFn }));
  }
  return config ? createOffer(config, body) : mockCreateOffer(body);
}

/**
 * Builds the confirm body: every traveller is insured, the lead traveller is the policyholder,
 * and the PNR is the `partner_transaction_id`.
 */
export function buildConfirmRequest(
  input: ConfirmInput,
  itinerary: Itinerary = itineraryFor(input.bookingReference, input.tripId),
): ConfirmOfferRequest {
  const market = MARKETS[input.marketId];
  const [lead] = itinerary.travellers;
  const insured = itinerary.travellers.map((t) => ({
    first_name: t.firstName,
    last_name: t.lastName,
    birth_date: t.birthDate,
  }));
  return {
    quotes: input.quoteIds.map((id) => ({ id, insured })),
    policyholder: {
      first_name: lead.firstName,
      last_name: lead.lastName,
      email: lead.email ?? '',
      country: market.country,
    },
    // The PNR links the policy to the PSS booking (needed later to sync cancellations/changes).
    partner_transaction_id: itinerary.bookingReference,
    // No payment_details: in the single-payment model KLM collects payment (Adyen) as merchant
    // of record, and confirm only records the sale. XCover rejects "adyen" as a provider value.
  };
}

/** Confirms the chosen cover after payment. */
export function confirm(input: ConfirmInput, config: XCoverConfig | null = readConfig(), fault?: Fault) {
  const body = buildConfirmRequest(input);
  if (fault === 'confirm-down') {
    return withFault(fault, config, (c, fetchFn) =>
      confirmOffer(c, input.offerId, body, input.idempotencyKey, { fetchFn }),
    );
  }
  return config
    ? confirmOffer(config, input.offerId, body, input.idempotencyKey)
    : mockConfirmOffer(input.offerId, body, MARKETS[input.marketId].currency, input.totalPrice);
}

/** Tells XCover the traveller declined the offer. */
export function optOut(offerId: string, config: XCoverConfig | null = readConfig()) {
  return config ? optOutOffer(config, offerId) : mockOptOut(offerId);
}
