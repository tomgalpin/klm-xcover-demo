/**
 * Maps a KLM itinerary to an XCover create-offer request (schema `travel-cse-interview`).
 * The schema isn't published; these field names come from the sandbox's validation
 * errors (see docs/xcover-api-notes.md).
 */

import type { Itinerary, Market } from '../booking/itinerary.ts';
import type { CreateOfferRequest } from './types.ts';

/**
 * Builds the create-offer request for an itinerary.
 * Contains no personal data: names and email are only sent at confirm, after opt-in.
 */
export function buildCreateOfferRequest(
  itinerary: Itinerary,
  market: Market,
  schema?: string,
): CreateOfferRequest {
  const segments = itinerary.inbound ? [itinerary.outbound, itinerary.inbound] : [itinerary.outbound];
  const count = (type: string) => itinerary.travellers.filter((t) => t.type === type).length;
  return {
    ...(schema ? { schema } : {}),
    customer: {
      currency: market.currency,
      language: market.language,
      country: market.country,
      // No personal data here: names, birth dates and email are sent only at confirm,
      // after the traveller has opted in (data minimisation).
    },
    context: {
      trip: {
        start_date: itinerary.outbound.departure,
        end_date: (itinerary.inbound ?? itinerary.outbound).arrival,
        is_return: Boolean(itinerary.inbound),
        departure_country: itinerary.outbound.from.country,
        destination_country: itinerary.outbound.to.country,
        total_cost: itinerary.fares[market.id], // ticket price for all passengers, in customer.currency
      },
      booking: {
        reservation_number: itinerary.bookingReference, // PNR from the PSS
      },
      flights: segments.map((segment) => ({
        departure_datetime: segment.departure,
        arrival_datetime: segment.arrival,
        departure_country: segment.from.country,
        arrival_country: segment.to.country,
      })),
      travellers: {
        adults: count('adult'),
        children: count('child'),
        infants: count('infant'),
        seniors: count('senior'),
      },
    },
    partner: {
      transaction_id: itinerary.bookingReference,
      metadata: { touchpoint: 'checkout-page', market: market.id },
    },
  };
}
