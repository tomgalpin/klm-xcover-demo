/**
 * Sample booking data for the mock KLM checkout, standing in for the PSS.
 * Shared by the server routes and the screens.
 */

export type MarketId = 'NL' | 'GB' | 'SE';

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
};

export const MARKETS: Record<MarketId, Market> = {
  NL: { id: 'NL', label: 'Netherlands', currency: 'EUR', language: 'nl', country: 'NL', locale: 'nl-NL' },
  GB: { id: 'GB', label: 'United Kingdom', currency: 'GBP', language: 'en', country: 'GB', locale: 'en-GB' },
  SE: { id: 'SE', label: 'Sweden', currency: 'SEK', language: 'sv', country: 'SE', locale: 'sv-SE' },
};

export const MARKET_IDS = Object.keys(MARKETS) as MarketId[];

/** True if a value is a supported market (a key of {@link MARKETS}). */
export function isMarketId(value: unknown): value is MarketId {
  return typeof value === 'string' && (MARKET_IDS as string[]).includes(value);
}

export type FlightSegment = {
  flightNumber: string;
  from: { code: string; city: string; country: string };
  to: { code: string; city: string; country: string };
  /** Local ISO date-time with offset, e.g. `"2027-03-12T10:15:00+01:00"`. */
  departure: string;
  arrival: string;
};

/** How XCover counts a traveller. */
export type TravellerType = 'adult' | 'child' | 'infant' | 'senior';

export type Traveller = {
  firstName: string;
  lastName: string;
  /** `YYYY-MM-DD`. */
  birthDate: string;
  type: TravellerType;
  email?: string;
};

export type TripId = 'NYC' | 'BCN' | 'DXB' | 'CPT' | 'LIS';

export type Itinerary = {
  tripId: TripId;
  /** The PNR from the PSS. */
  bookingReference: string;
  cabin: string;
  outbound: FlightSegment;
  /** Missing for a one-way trip. */
  inbound?: FlightSegment;
  /** The first traveller is the lead booker (policyholder). */
  travellers: Traveller[];
  /** Ticket price for all passengers, per market currency. */
  fares: Record<MarketId, number>;
};

/** A sample booking, before it gets a PNR. */
export type Trip = Omit<Itinerary, 'bookingReference'> & {
  /** Short label for the trip picker, e.g. `"New York · 2 adults"`. */
  label: string;
};

const AMS = { code: 'AMS', city: 'Amsterdam', country: 'NL' };
const JFK = { code: 'JFK', city: 'New York', country: 'US' };
const BCN = { code: 'BCN', city: 'Barcelona', country: 'ES' };
const DXB = { code: 'DXB', city: 'Dubai', country: 'AE' };
const CPT = { code: 'CPT', city: 'Cape Town', country: 'ZA' };
const LIS = { code: 'LIS', city: 'Lisbon', country: 'PT' };

/**
 * Five sample bookings that exercise XCover's pricing and eligibility:
 * trip cost, destination, length, one-way vs return, children and seniors.
 * (Lisbon is ineligible in the sandbox: the product doesn't cover seniors.)
 */
export const TRIPS: Record<TripId, Trip> = {
  NYC: {
    tripId: 'NYC',
    label: 'New York · 2 adults',
    cabin: 'Economy',
    outbound: { flightNumber: 'KL641', from: AMS, to: JFK, departure: '2027-03-12T10:15:00+01:00', arrival: '2027-03-12T12:35:00-05:00' },
    inbound: { flightNumber: 'KL642', from: JFK, to: AMS, departure: '2027-03-20T17:30:00-04:00', arrival: '2027-03-21T07:05:00+01:00' },
    travellers: [
      { firstName: 'Sanne', lastName: 'de Vries', birthDate: '1988-04-17', type: 'adult', email: 'sanne.devries@example.com' },
      { firstName: 'Daan', lastName: 'de Vries', birthDate: '1986-09-02', type: 'adult' },
    ],
    fares: { NL: 1298, GB: 1124, SE: 14950 },
  },
  BCN: {
    tripId: 'BCN',
    label: 'Barcelona · one-way · 1 adult',
    cabin: 'Economy',
    outbound: { flightNumber: 'KL1675', from: AMS, to: BCN, departure: '2027-04-16T07:05:00+02:00', arrival: '2027-04-16T09:20:00+02:00' },
    travellers: [{ firstName: 'Lars', lastName: 'Bakker', birthDate: '1992-01-23', type: 'adult', email: 'lars.bakker@example.com' }],
    fares: { NL: 139, GB: 121, SE: 1590 },
  },
  DXB: {
    tripId: 'DXB',
    label: 'Dubai · 2 adults, 1 child',
    cabin: 'Economy',
    outbound: { flightNumber: 'KL427', from: AMS, to: DXB, departure: '2027-05-07T14:55:00+02:00', arrival: '2027-05-08T00:05:00+04:00' },
    inbound: { flightNumber: 'KL428', from: DXB, to: AMS, departure: '2027-05-15T02:10:00+04:00', arrival: '2027-05-15T07:05:00+02:00' },
    travellers: [
      { firstName: 'Emma', lastName: 'Jansen', birthDate: '1985-06-11', type: 'adult', email: 'emma.jansen@example.com' },
      { firstName: 'Thomas', lastName: 'Jansen', birthDate: '1983-02-28', type: 'adult' },
      { firstName: 'Noah', lastName: 'Jansen', birthDate: '2016-10-05', type: 'child' },
    ],
    fares: { NL: 2385, GB: 2065, SE: 27450 },
  },
  CPT: {
    tripId: 'CPT',
    label: 'Cape Town · family of 4',
    cabin: 'Economy',
    outbound: { flightNumber: 'KL597', from: AMS, to: CPT, departure: '2027-07-10T10:20:00+02:00', arrival: '2027-07-10T21:55:00+02:00' },
    inbound: { flightNumber: 'KL598', from: CPT, to: AMS, departure: '2027-07-26T19:10:00+02:00', arrival: '2027-07-27T06:45:00+02:00' },
    travellers: [
      { firstName: 'Fleur', lastName: 'Visser', birthDate: '1982-03-19', type: 'adult', email: 'fleur.visser@example.com' },
      { firstName: 'Bram', lastName: 'Visser', birthDate: '1980-12-07', type: 'adult' },
      { firstName: 'Mila', lastName: 'Visser', birthDate: '2014-08-14', type: 'child' },
      { firstName: 'Finn', lastName: 'Visser', birthDate: '2018-05-30', type: 'child' },
    ],
    fares: { NL: 4920, GB: 4260, SE: 56650 },
  },
  LIS: {
    tripId: 'LIS',
    label: 'Lisbon · 2 seniors',
    cabin: 'Economy',
    outbound: { flightNumber: 'KL1691', from: AMS, to: LIS, departure: '2027-09-03T09:40:00+02:00', arrival: '2027-09-03T11:30:00+01:00' },
    inbound: { flightNumber: 'KL1692', from: LIS, to: AMS, departure: '2027-09-10T12:25:00+01:00', arrival: '2027-09-10T16:10:00+02:00' },
    travellers: [
      { firstName: 'Henk', lastName: 'Mulder', birthDate: '1951-07-02', type: 'senior', email: 'henk.mulder@example.com' },
      { firstName: 'Ria', lastName: 'Mulder', birthDate: '1953-11-15', type: 'senior' },
    ],
    fares: { NL: 418, GB: 362, SE: 4810 },
  },
};

export const TRIP_IDS = Object.keys(TRIPS) as TripId[];

/** True if a value is one of the sample trips. */
export function isTripId(value: unknown): value is TripId {
  return typeof value === 'string' && (TRIP_IDS as string[]).includes(value);
}

/** A PNR-style reference (6 chars, no ambiguous I/O/0/1). Stands in for the PSS creating a booking. */
export function newBookingReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

/** True if a value looks like a PNR (6 uppercase letters or digits). */
export function isBookingReference(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z0-9]{6}$/.test(value);
}

/** A sample trip with the given PNR (New York by default). */
export function itineraryFor(bookingReference: string, tripId: TripId = 'NYC'): Itinerary {
  const { label: _label, ...trip } = TRIPS[tripId];
  return { ...trip, bookingReference };
}

/** The New York trip with a fixed PNR. */
export const SAMPLE_ITINERARY: Itinerary = itineraryFor('KL7X2Q');
