import { itineraryFor, MARKETS, SAMPLE_ITINERARY, type MarketId } from '@/lib/booking/itinerary';

import { buildCreateOfferRequest } from '../travel-context';

type TravelContext = {
  trip: Record<string, unknown>;
  booking: { reservation_number: string };
  flights: Record<string, unknown>[];
  travellers: Record<string, number>;
};

const contextOf = (marketId: MarketId = 'NL') =>
  buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS[marketId]).context as TravelContext;

describe('buildCreateOfferRequest', () => {
  test.each([
    ['NL', 'EUR', 'nl', 'NL'],
    ['GB', 'GBP', 'en', 'GB'],
    ['SE', 'SEK', 'sv', 'SE'],
  ] as const)('sets the %s customer currency, language and country', (marketId, currency, language, country) => {
    expect(buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS[marketId]).customer).toEqual({
      currency,
      language,
      country,
    });
  });

  test('maps the trip fields the travel-cse-interview schema requires', () => {
    expect(contextOf().trip).toEqual({
      start_date: SAMPLE_ITINERARY.outbound.departure,
      end_date: SAMPLE_ITINERARY.inbound!.arrival,
      is_return: true,
      departure_country: 'NL',
      destination_country: 'US',
      total_cost: 1298,
    });
  });

  test('prices the trip in the market currency', () => {
    expect(contextOf('GB').trip.total_cost).toBe(1124);
    expect(contextOf('SE').trip.total_cost).toBe(14950);
  });

  test('includes both flight segments with countries and local times', () => {
    expect(contextOf().flights).toEqual([
      {
        departure_datetime: '2027-03-12T10:15:00+01:00',
        arrival_datetime: '2027-03-12T12:35:00-05:00',
        departure_country: 'NL',
        arrival_country: 'US',
      },
      {
        departure_datetime: '2027-03-20T17:30:00-04:00',
        arrival_datetime: '2027-03-21T07:05:00+01:00',
        departure_country: 'US',
        arrival_country: 'NL',
      },
    ]);
  });

  test('a one-way trip has one flight, is_return false and ends on arrival', () => {
    const context = buildCreateOfferRequest(itineraryFor('ABC234', 'BCN'), MARKETS.NL).context as TravelContext;
    expect(context.trip).toMatchObject({
      is_return: false,
      end_date: '2027-04-16T09:20:00+02:00',
      destination_country: 'ES',
      total_cost: 139,
    });
    expect(context.flights).toHaveLength(1);
  });

  test.each([
    ['DXB', { adults: 2, children: 1, infants: 0, seniors: 0 }],
    ['CPT', { adults: 2, children: 2, infants: 0, seniors: 0 }],
    ['LIS', { adults: 0, children: 0, infants: 0, seniors: 2 }],
  ] as const)('counts %s travellers by type', (tripId, counts) => {
    const context = buildCreateOfferRequest(itineraryFor('ABC234', tripId), MARKETS.GB).context as TravelContext;
    expect(context.travellers).toEqual(counts);
  });

  test('counts travellers as adults', () => {
    expect(contextOf().travellers).toEqual({ adults: 2, children: 0, infants: 0, seniors: 0 });
  });

  test('links the offer to the PNR and tags the touchpoint and market', () => {
    const request = buildCreateOfferRequest(itineraryFor('ABC234'), MARKETS.GB);
    expect((request.context as TravelContext).booking).toEqual({ reservation_number: 'ABC234' });
    expect(request.partner).toEqual({
      transaction_id: 'ABC234',
      metadata: { touchpoint: 'checkout-page', market: 'GB' },
    });
  });

  test('includes the offer schema only when one is configured', () => {
    expect(buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS.NL)).not.toHaveProperty('schema');
    expect(buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS.NL, 'travel-cse-interview').schema).toBe(
      'travel-cse-interview',
    );
  });

  test('sends no personal data before the traveller opts in (data minimisation)', () => {
    const serialized = JSON.stringify(buildCreateOfferRequest(SAMPLE_ITINERARY, MARKETS.NL));
    for (const t of SAMPLE_ITINERARY.travellers) {
      expect(serialized).not.toContain(t.firstName);
      expect(serialized).not.toContain(t.lastName);
      expect(serialized).not.toContain(t.birthDate);
      if (t.email) expect(serialized).not.toContain(t.email);
    }
  });
});
