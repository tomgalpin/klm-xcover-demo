// Maps a KLM itinerary to the XCover create-offer request.
//
// UNCONFIRMED: the `context` field names are defined per partner by the offer
// schema (agreed with the Cover Genius CSE) and are not published. These are
// best guesses covering what the brief says pricing depends on (route, travel
// dates, trip cost, number of passengers). Replace them with the real schema
// once the sandbox responds; this file is the only place that needs to change.

import type { Itinerary, Market } from '../booking/itinerary.ts';
import type { CreateOfferRequest } from './types.ts';

export function buildCreateOfferRequest(itinerary: Itinerary, market: Market): CreateOfferRequest {
  const lead = itinerary.travellers[0];
  return {
    customer: {
      currency: market.currency,
      language: market.language,
      country: market.country,
      email: lead.email,
    },
    context: {
      trip_type: 'return',
      trip_start_date: itinerary.outbound.departure,
      trip_end_date: itinerary.inbound.arrival,
      departure_country: itinerary.outbound.from.country,
      destination_country: itinerary.outbound.to.country,
      trip_cost: market.fareTotal,
      number_of_travellers: itinerary.travellers.length,
      travellers: itinerary.travellers.map((t) => ({
        first_name: t.firstName,
        last_name: t.lastName,
        birth_date: t.birthDate,
      })),
      flights: [itinerary.outbound, itinerary.inbound].map((segment) => ({
        flight_number: segment.flightNumber,
        departure_airport: segment.from.code,
        arrival_airport: segment.to.code,
        departure_datetime: segment.departure,
        arrival_datetime: segment.arrival,
      })),
    },
    partner: {
      transaction_id: itinerary.bookingReference,
      metadata: { touchpoint: 'checkout-page', market: market.id },
    },
  };
}
