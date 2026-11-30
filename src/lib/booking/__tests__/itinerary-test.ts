import {
  isBookingReference,
  isMarketId,
  itineraryFor,
  MARKETS,
  newBookingReference,
  SAMPLE_ITINERARY,
} from '../itinerary';

describe('MARKETS', () => {
  test('defines the NL and UK markets with matching currency, language, country and locale', () => {
    expect(MARKETS.NL).toMatchObject({ id: 'NL', currency: 'EUR', language: 'nl', country: 'NL', locale: 'nl-NL' });
    expect(MARKETS.GB).toMatchObject({ id: 'GB', currency: 'GBP', language: 'en', country: 'GB', locale: 'en-GB' });
  });

  test('prices the fare for all passengers in each market', () => {
    expect(MARKETS.NL.fareTotal).toBeGreaterThan(0);
    expect(MARKETS.GB.fareTotal).toBeGreaterThan(0);
  });
});

describe('isMarketId', () => {
  test.each(['NL', 'GB'])('accepts %s', (id) => expect(isMarketId(id)).toBe(true));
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
    expect(SAMPLE_ITINERARY.inbound.from.code).toBe('JFK');
    expect(SAMPLE_ITINERARY.inbound.to.code).toBe('AMS');
    expect(SAMPLE_ITINERARY.travellers).toHaveLength(2);
  });

  test('returns after it departs', () => {
    expect(Date.parse(SAMPLE_ITINERARY.inbound.departure)).toBeGreaterThan(
      Date.parse(SAMPLE_ITINERARY.outbound.arrival),
    );
  });
});
