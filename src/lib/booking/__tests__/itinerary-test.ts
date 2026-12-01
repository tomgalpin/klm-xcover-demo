import {
  isBookingReference,
  isMarketId,
  isTripId,
  itineraryFor,
  MARKET_IDS,
  MARKETS,
  newBookingReference,
  SAMPLE_ITINERARY,
  TRIP_IDS,
  TRIPS,
} from '../itinerary';

describe('MARKETS', () => {
  test('defines the NL, UK and Swedish markets with matching currency, language, country and locale', () => {
    expect(MARKETS.NL).toMatchObject({ id: 'NL', currency: 'EUR', language: 'nl', country: 'NL', locale: 'nl-NL' });
    expect(MARKETS.GB).toMatchObject({ id: 'GB', currency: 'GBP', language: 'en', country: 'GB', locale: 'en-GB' });
    expect(MARKETS.SE).toMatchObject({ id: 'SE', currency: 'SEK', language: 'sv', country: 'SE', locale: 'sv-SE' });
  });

  test('MARKET_IDS lists every market', () => {
    expect(MARKET_IDS).toEqual(['NL', 'GB', 'SE']);
  });
});

describe('TRIPS', () => {
  test.each(TRIP_IDS)('%s departs from Amsterdam, has a fare in every market and a lead traveller with an email', (id) => {
    const trip = TRIPS[id];
    expect(trip.tripId).toBe(id);
    expect(trip.outbound.from.code).toBe('AMS');
    for (const market of MARKET_IDS) expect(trip.fares[market]).toBeGreaterThan(0);
    expect(trip.travellers[0].email).toMatch(/@example\.com$/);
  });

  test.each(TRIP_IDS.filter((id) => TRIPS[id].inbound))('%s returns after it arrives', (id) => {
    expect(Date.parse(TRIPS[id].inbound!.departure)).toBeGreaterThan(Date.parse(TRIPS[id].outbound.arrival));
  });

  test('covers one-way, children and seniors', () => {
    expect(TRIPS.BCN.inbound).toBeUndefined();
    expect(TRIPS.DXB.travellers.some((t) => t.type === 'child')).toBe(true);
    expect(TRIPS.LIS.travellers.every((t) => t.type === 'senior')).toBe(true);
  });
});

describe('isTripId', () => {
  test.each(TRIP_IDS)('accepts %s', (id) => expect(isTripId(id)).toBe(true));
  test.each(['nyc', 'PAR', '', null, 1])('rejects %p', (id) => expect(isTripId(id)).toBe(false));
});

describe('isMarketId', () => {
  test.each(['NL', 'GB', 'SE'])('accepts %s', (id) => expect(isMarketId(id)).toBe(true));
  test.each(['nl', 'UK', 'FR', '', null, undefined, 1])('rejects %p', (id) => expect(isMarketId(id)).toBe(false));
});

describe('newBookingReference', () => {
  test('creates a 6-character PNR without ambiguous characters (I, O, 0, 1)', () => {
    for (let i = 0; i < 200; i++) {
      const pnr = newBookingReference();
      expect(pnr).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
      expect(isBookingReference(pnr)).toBe(true);
    }
  });

  test('creates a different PNR each time (XCover allows one policy per PNR)', () => {
    const pnrs = new Set(Array.from({ length: 50 }, newBookingReference));
    expect(pnrs.size).toBe(50);
  });
});

describe('isBookingReference', () => {
  test.each(['KL7X2Q', 'ABC234'])('accepts %s', (pnr) => expect(isBookingReference(pnr)).toBe(true));
  test.each(['kl7x2q', 'KL7X2', 'KL7X2QQ', 'KL-X2Q', '', null, 123456])('rejects %p', (pnr) =>
    expect(isBookingReference(pnr)).toBe(false),
  );
});

describe('itineraryFor', () => {
  test('uses the chosen trip with the given PNR, without its picker label', () => {
    const itinerary = itineraryFor('ABC234', 'CPT');
    expect(itinerary.tripId).toBe('CPT');
    expect(itinerary.bookingReference).toBe('ABC234');
    expect(itinerary.travellers).toHaveLength(4);
    expect(itinerary).not.toHaveProperty('label');
  });

  test('uses the sample trip with the given PNR, without changing the sample', () => {
    const itinerary = itineraryFor('ABC234');
    expect(itinerary.bookingReference).toBe('ABC234');
    expect(itinerary.outbound).toBe(SAMPLE_ITINERARY.outbound);
    expect(itinerary.travellers).toBe(SAMPLE_ITINERARY.travellers);
    expect(SAMPLE_ITINERARY.bookingReference).toBe('KL7X2Q');
  });
});

describe('SAMPLE_ITINERARY', () => {
  test('is a return trip Amsterdam ⇄ New York for two passengers', () => {
    expect(SAMPLE_ITINERARY.outbound.from.code).toBe('AMS');
    expect(SAMPLE_ITINERARY.outbound.to.code).toBe('JFK');
    expect(SAMPLE_ITINERARY.inbound?.from.code).toBe('JFK');
    expect(SAMPLE_ITINERARY.inbound?.to.code).toBe('AMS');
    expect(SAMPLE_ITINERARY.travellers).toHaveLength(2);
  });

  test('returns after it departs', () => {
    expect(Date.parse(SAMPLE_ITINERARY.inbound!.departure)).toBeGreaterThan(
      Date.parse(SAMPLE_ITINERARY.outbound.arrival),
    );
  });
});
