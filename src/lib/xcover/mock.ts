// Mock mode: used ONLY when no sandbox credentials are configured.
// Responses follow the documented Offers API shape so the UI can be built and
// demoed offline. Every exchange is tagged `source: 'mock'` and the UI labels it,
// so mock data is never presented as a live integration.

import type {
  ApiExchange,
  BookingResponse,
  ConfirmOfferRequest,
  CreateOfferRequest,
  OfferResponse,
} from './types.ts';

const MOCK_BASE_URL = 'https://api.xcover.com/x/partners/MOCK';
const MOCK_HEADERS = { note: 'Mock mode: no request was sent (no sandbox credentials configured)' };

// Illustrative premiums per currency for 2 travellers. Not real XCover pricing.
const PRICES: Record<string, { comprehensive: number; cancellation: number }> = {
  EUR: { comprehensive: 64.9, cancellation: 38.5 },
  GBP: { comprehensive: 56.4, cancellation: 33.2 },
};

function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat(currency === 'GBP' ? 'en-GB' : 'nl-NL', { style: 'currency', currency }).format(
    amount,
  );
}

function randomId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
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

export async function mockCreateOffer(body: CreateOfferRequest): Promise<ApiExchange<OfferResponse>> {
  const started = Date.now();
  await delay(120 + Math.random() * 80);

  const currency = body.customer.currency;
  const prices = PRICES[currency] ?? PRICES.EUR;
  const context = body.context as { trip_start_date?: string; trip_end_date?: string };
  const product = (key: 'comprehensive' | 'cancellation') => ({
    id: randomId(`quote-${key}`),
    product_config_id: `mock-${key}`,
    type: 'xcover-product',
    details: {
      start_date: context.trip_start_date,
      end_date: context.trip_end_date,
      pds_url: 'https://www.xcover.com/en/pds/mock',
      finance: {
        price: { total_amount: prices[key], total_amount_formatted: formatMoney(prices[key], currency) },
      },
    },
  });
  const comprehensive = product('comprehensive');
  const cancellation = product('cancellation');

  const offer: OfferResponse = {
    id: randomId('offer'),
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

  return exchange('Create offer', 'POST', '/offers/', body, 200, offer, Date.now() - started);
}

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
  };
  return exchange('Confirm offer', 'POST', `/offers/${offerId}/confirm/`, body, 200, booking, Date.now() - started);
}

export async function mockOptOut(offerId: string): Promise<ApiExchange<null>> {
  const started = Date.now();
  await delay(80 + Math.random() * 60);
  return exchange('Opt out', 'POST', `/offers/${offerId}/opt_out/`, undefined, 204, null, Date.now() - started);
}
