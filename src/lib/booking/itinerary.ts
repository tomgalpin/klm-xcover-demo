/**
 * Sample booking data for the mock KLM checkout, standing in for the PSS.
 * Shared by the server routes and the screens.
 */

export type MarketId = 'NL' | 'GB';

/** A point of sale: where the traveller books from. */
export type Market = {
  id: MarketId;
  label: string;
  /** ISO 4217, e.g. `"EUR"`. */
  currency: string;
  /** Content language requested from XCover. */
  language: string;
  /** ISO 3166-1 alpha-2: the traveller's country of residence. */
  country: string;
  /** For formatting numbers and dates in the UI, e.g. `"nl-NL"`. */
  locale: string;
  /** Ticket price for all passengers, in `currency`. */
  fareTotal: number;
};

export const MARKETS: Record<MarketId, Market> = {
  NL: {
    id: 'NL',
    label: 'Netherlands',
    currency: 'EUR',
    language: 'nl',
    country: 'NL',
    locale: 'nl-NL',
    fareTotal: 1298,
  },
  GB: {
    id: 'GB',
    label: 'United Kingdom',
    currency: 'GBP',
    language: 'en',
    country: 'GB',
    locale: 'en-GB',
    fareTotal: 1124,
  },
};

/** True if a value is a supported market (`"NL"` or `"GB"`). */
export function isMarketId(value: unknown): value is MarketId {
  return value === 'NL' || value === 'GB';
}

export type FlightSegment = {
  flightNumber: string;
  from: { code: string; city: string; country: string };
  to: { code: string; city: string; country: string };
  /** Local ISO date-time with offset, e.g. `"2027-03-12T10:15:00+01:00"`. */
  departure: string;
  arrival: string;
};

export type Traveller = {
  firstName: string;
  lastName: string;
  /** `YYYY-MM-DD`. */
  birthDate: string;
  email?: string;
};

export type Itinerary = {
  /** The PNR from the PSS. */
  bookingReference: string;
  cabin: string;
  outbound: FlightSegment;
  inbound: FlightSegment;
  travellers: Traveller[];
};

/** A PNR-style reference (6 chars, no ambiguous I/O/0/1). Stands in for the PSS creating a booking. */
export function newBookingReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

/** True if a value looks like a PNR (6 uppercase letters or digits). */
export function isBookingReference(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z0-9]{6}$/.test(value);
}

/** The sample trip with the given PNR. */
export function itineraryFor(bookingReference: string): Itinerary {
  return { ...SAMPLE_ITINERARY, bookingReference };
}

const AMS = { code: 'AMS', city: 'Amsterdam', country: 'NL' };
const JFK = { code: 'JFK', city: 'New York', country: 'US' };

export const SAMPLE_ITINERARY: Itinerary = {
  bookingReference: 'KL7X2Q',
  cabin: 'Economy',
  outbound: {
    flightNumber: 'KL641',
    from: AMS,
    to: JFK,
    departure: '2027-03-12T10:15:00+01:00',
    arrival: '2027-03-12T12:35:00-05:00',
  },
  inbound: {
    flightNumber: 'KL642',
    from: JFK,
    to: AMS,
    departure: '2027-03-20T17:30:00-04:00',
    arrival: '2027-03-21T07:05:00+01:00',
  },
  travellers: [
    { firstName: 'Sanne', lastName: 'de Vries', birthDate: '1988-04-17', email: 'sanne.devries@example.com' },
    { firstName: 'Daan', lastName: 'de Vries', birthDate: '1986-09-02' },
  ],
};
