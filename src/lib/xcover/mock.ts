/**
 * Mock mode, used only when no sandbox credentials are configured.
 * Responses follow the Offers API shape and are tagged `source: 'mock'`, so the UI
 * labels them and they're never presented as live.
 */

import { XCOVER_ENDPOINTS } from './endpoints.ts';
import type {
  ApiExchange,
  BookingResponse,
  ConfirmOfferRequest,
  CreateOfferRequest,
  OfferResponse,
} from './types.ts';

// Same paths as live mode (endpoints.ts), with a placeholder partner code.
const MOCK_BASE_URL = 'https://api.xcover.com/x';
const MOCK_PARTNER = 'MOCK';
const MOCK_HEADERS = { note: 'Mock mode: no request was sent (no sandbox credentials configured)' };

// Illustrative premiums as a share of the trip cost. Not real XCover pricing.
const RATES = { comprehensive: 0.05, cancellation: 0.03 };
const round2 = (n: number) => Math.round(n * 100) / 100;

const LOCALES: Record<string, string> = { GBP: 'en-GB', SEK: 'sv-SE' };

function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat(LOCALES[currency] ?? 'nl-NL', { style: 'currency', currency }).format(amount);
}

// Real XCover ids are UUIDs, and the API routes only accept UUIDs.
function randomId(): string {
  return crypto.randomUUID();
}

function bookingId(): string {
  const block = () => Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, '0');
  return `${block()}-${block()}-INS`;
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function exchange<T>(
  label: string,
  method: string,
  path: string,
  body: unknown,
  status: number,
  responseBody: T,
  latencyMs: number,
): ApiExchange<T> {
  return {
    label,
    request: { method, url: `${MOCK_BASE_URL}${path}`, headers: MOCK_HEADERS, body },
    response: { status, body: responseBody },
    ok: status < 300,
    latencyMs,
    attempts: 1,
    source: 'mock',
    timestamp: new Date().toISOString(),
  };
}

/**
 * Returns a mock offer with two products priced from the trip cost, in the request's currency.
 * Like the sandbox, rejects trips with seniors or without an adult (422).
 */
export async function mockCreateOffer(body: CreateOfferRequest): Promise<ApiExchange<OfferResponse>> {
  const started = Date.now();
  await delay(120 + Math.random() * 80);

  const currency = body.customer.currency;
  const { trip, travellers } = body.context as {
    trip?: { start_date?: string; end_date?: string; total_cost?: number };
    travellers?: { adults?: number; seniors?: number };
  };
  const rejections = [
    ...(travellers?.adults ? [] : ['Policy must include at least one insured adult']),
    ...(travellers?.seniors ? ['Policy does not cover seniors.'] : []),
  ];
  if (rejections.length) {
    const error = { type: 'validation_error', code: 'offer_quote_generation_failed', errors: [{ code: 'offer_quote_pricing_error', details: rejections }] };
    return exchange('Create offer', 'POST', XCOVER_ENDPOINTS.createOffer(MOCK_PARTNER), body, 422, error as unknown as OfferResponse, Date.now() - started);
  }
  const cost = trip?.total_cost ?? 0;
  const prices = { comprehensive: round2(cost * RATES.comprehensive), cancellation: round2(cost * RATES.cancellation) };
  const product = (key: 'comprehensive' | 'cancellation') => ({
    id: randomId(),
    product_config_id: `mock-${key}`,
    type: 'xcover-product',
    details: {
      start_date: trip?.start_date,
      end_date: trip?.end_date,
      pds_url: 'https://www.xcover.com/en/pds/mock',
      finance: {
        price: { total_amount: prices[key], total_amount_formatted: formatMoney(prices[key], currency) },
      },
    },
  });
  const comprehensive = product('comprehensive');
  const cancellation = product('cancellation');

  const offer: OfferResponse = {
    id: randomId(),
    currency,
    products: [comprehensive, cancellation],
    content: {
      locale: `${body.customer.language}-${body.customer.country}`,
      title: 'Protect your trip',
      heading: 'Travel with peace of mind',
      description: 'Cover for medical emergencies, cancellations and disruption, for every traveller on this booking.',
      disclaimer: 'Mock content for offline development. Live content is returned by the XCover API.',
      positive_cta: 'Yes, protect my trip',
      negative_cta: 'No thanks, I will travel without cover',
      products: [
        {
          id: comprehensive.id,
          title: 'Comprehensive travel insurance',
          description: 'Medical, baggage and cancellation cover for the whole trip.',
          benefits: {
            benefit_1: 'Emergency medical expenses',
            benefit_2: 'Trip cancellation and curtailment',
            benefit_3: 'Lost, stolen or delayed baggage',
            benefit_4: 'Flight delay compensation',
          },
          exclusions: { exclusion_1: 'Pre-existing medical conditions not declared' },
        },
        {
          id: cancellation.id,
          title: 'Trip cancellation',
          description: 'Get your trip cost back if you cannot travel for a covered reason.',
          benefits: {
            benefit_1: 'Refund of non-refundable trip costs',
            benefit_2: 'Illness, injury or family emergency',
          },
          exclusions: { exclusion_1: 'Change of plans without a covered reason' },
        },
      ],
    },
    errors: {},
  };

  return exchange('Create offer', 'POST', XCOVER_ENDPOINTS.createOffer(MOCK_PARTNER), body, 200, offer, Date.now() - started);
}

/** Returns a mock confirmed booking. */
export async function mockConfirmOffer(
  offerId: string,
  body: ConfirmOfferRequest,
  currency: string,
  totalPrice: number,
): Promise<ApiExchange<BookingResponse>> {
  const started = Date.now();
  await delay(350 + Math.random() * 200);
  const booking: BookingResponse = {
    id: bookingId(),
    status: 'CONFIRMED',
    currency,
    total_price: totalPrice,
    total_price_formatted: formatMoney(totalPrice, currency),
    pds_url: 'https://www.xcover.com/en/pds/mock',
    coi: { url: 'https://www.xcover.com/en/coi/mock' },
    fnol_link: 'https://www.xcover.com/en/account/claims/fnol?bookingID=mock',
  };
  return exchange('Confirm offer', 'POST', XCOVER_ENDPOINTS.confirmOffer(MOCK_PARTNER, offerId), body, 200, booking, Date.now() - started);
}

/** Returns a mock opt-out (204). */
export async function mockOptOut(offerId: string): Promise<ApiExchange<null>> {
  const started = Date.now();
  await delay(80 + Math.random() * 60);
  return exchange('Opt out', 'POST', XCOVER_ENDPOINTS.optOut(MOCK_PARTNER, offerId), undefined, 204, null, Date.now() - started);
}
