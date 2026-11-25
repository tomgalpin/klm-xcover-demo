// Maps a KLM itinerary (as held in the PSS) to an XCover create-offer request for
// the "travel-cse-interview" offer schema.
//
// The schema isn't published. These field names were found from the sandbox's own
// validation errors (see BUILD_LOG.md, M1). Required: trip.start_date, trip.end_date,
// booking.reservation_number. trip.total_cost drives pricing.

import type { Itinerary, Market } from '../booking/itinerary.ts';
import type { CreateOfferRequest } from './types.ts';

export function buildCreateOfferRequest(
  itinerary: Itinerary,
  market: Market,
  schema?: string,
): CreateOfferRequest {
  const segments = [itinerary.outbound, itinerary.inbound];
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
        end_date: itinerary.inbound.arrival,
        is_return: true,
        departure_country: itinerary.outbound.from.country,
        destination_country: itinerary.outbound.to.country,
        total_cost: market.fareTotal, // ticket price for all passengers, in customer.currency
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
        adults: itinerary.travellers.length,
        children: 0,
        infants: 0,
        seniors: 0,
      },
    },
    partner: {
      transaction_id: itinerary.bookingReference,
      metadata: { touchpoint: 'checkout-page', market: market.id },
    },
  };
}
