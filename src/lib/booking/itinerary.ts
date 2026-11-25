// Sample booking data for the mock KLM checkout. Framework-free so server routes
// and screens share one source of truth.

export type MarketId = 'NL' | 'GB';

export type Market = {
  id: MarketId;
  label: string;
  flag: string;
  currency: string; // ISO 4217
  language: string; // content language requested from XCover
  country: string; // ISO 3166-1 alpha-2, the traveller's country of residence
  locale: string; // for number/date formatting in the UI
  fareTotal: number; // total ticket price for all passengers, in `currency`
};

export const MARKETS: Record<MarketId, Market> = {
  NL: {
    id: 'NL',
    label: 'Netherlands',
    flag: '🇳🇱',
    currency: 'EUR',
    language: 'nl',
    country: 'NL',
    locale: 'nl-NL',
    fareTotal: 1298,
  },
  GB: {
    id: 'GB',
    label: 'United Kingdom',
    flag: '🇬🇧',
    currency: 'GBP',
    language: 'en',
    country: 'GB',
    locale: 'en-GB',
    fareTotal: 1124,
  },
};

export function isMarketId(value: unknown): value is MarketId {
  return value === 'NL' || value === 'GB';
}

export type FlightSegment = {
  flightNumber: string;
  from: { code: string; city: string; country: string };
  to: { code: string; city: string; country: string };
  departure: string; // local ISO date-time
  arrival: string;
};

export type Traveller = {
  firstName: string;
  lastName: string;
  birthDate: string; // YYYY-MM-DD
  email?: string;
};

export type Itinerary = {
  bookingReference: string; // PNR from the PSS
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

export function isBookingReference(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z0-9]{6}$/.test(value);
}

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
