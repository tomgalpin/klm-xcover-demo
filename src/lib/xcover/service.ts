// Checkout-facing XCover operations. Chooses the live API when credentials are
// configured, otherwise labelled mock mode. Used by the server API routes.

import { MARKETS, SAMPLE_ITINERARY, type Itinerary, type MarketId } from '../booking/itinerary.ts';
import { confirmOffer, createOffer, optOutOffer } from './client.ts';
import { readConfig } from './config.ts';
import { mockConfirmOffer, mockCreateOffer, mockOptOut } from './mock.ts';
import { buildCreateOfferRequest } from './travel-context.ts';
import type { ConfirmOfferRequest, XCoverConfig } from './types.ts';

export type ConfirmInput = {
  marketId: MarketId;
  offerId: string;
  quoteIds: string[];
  idempotencyKey: string;
  paymentReference: string; // Adyen pspReference from the (simulated) payment
  /** Total insurance price shown to the traveller; only used to build mock responses. */
  totalPrice: number;
};

export function getOffer(
  marketId: MarketId,
  itinerary: Itinerary = SAMPLE_ITINERARY,
  config: XCoverConfig | null = readConfig(),
) {
  const body = buildCreateOfferRequest(itinerary, MARKETS[marketId]);
  return config ? createOffer(config, body) : mockCreateOffer(body);
}

export function buildConfirmRequest(
  input: ConfirmInput,
  itinerary: Itinerary = SAMPLE_ITINERARY,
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
    partner_transaction_id: itinerary.bookingReference,
    payment_details: { provider: 'adyen', transaction_id: input.paymentReference },
  };
}

export function confirm(input: ConfirmInput, config: XCoverConfig | null = readConfig()) {
  const body = buildConfirmRequest(input);
  return config
    ? confirmOffer(config, input.offerId, body, input.idempotencyKey)
    : mockConfirmOffer(input.offerId, body, MARKETS[input.marketId].currency, input.totalPrice);
}

export function optOut(offerId: string, config: XCoverConfig | null = readConfig()) {
  return config ? optOutOffer(config, offerId) : mockOptOut(offerId);
}
