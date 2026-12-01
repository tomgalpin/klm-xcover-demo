// Shared test data. Lives outside __tests__ so Jest doesn't run it as a test file.

import type { MarketId } from '@/lib/booking/itinerary';
import type { ApiExchange, BookingResponse, OfferResponse } from '@/lib/xcover/types';

export const UUID_A = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';
export const UUID_B = '7a6b5c4d-3e2f-4a1b-9c8d-7e6f5a4b3c2d';
export const UUID_C = 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f';

/** Real create-offer responses captured from the XCover sandbox. */
const OFFER_FIXTURES: Record<MarketId, unknown> = {
  NL: require('@/lib/xcover/fixtures/offer-NL.json'),
  GB: require('@/lib/xcover/fixtures/offer-GB.json'),
  SE: require('@/lib/xcover/fixtures/offer-SE.json'),
};

export function liveOffer(market: MarketId): OfferResponse {
  return structuredClone((OFFER_FIXTURES[market] as ApiExchange<OfferResponse>).response!.body);
}

export function exchange<T>(overrides: Partial<ApiExchange<T>> = {}): ApiExchange<T> {
  return {
    label: 'Create offer',
    request: {
      method: 'POST',
      url: 'https://api.xcover-staging.com/xcover/partners/E3CCM/offers/?include_content=true',
      headers: { 'X-Api-Key': '••••hfa3', Authorization: 'Signature keyId="••••hfa3",signature="[redacted]"' },
      body: { customer: { currency: 'EUR' } },
    },
    response: { status: 200, body: {} as T },
    ok: true,
    latencyMs: 210,
    attempts: 1,
    source: 'live',
    timestamp: '2026-11-30T10:00:00.000Z',
    ...overrides,
  };
}

export function offerExchange(market: MarketId = 'NL', overrides: Partial<ApiExchange<OfferResponse>> = {}) {
  const offer = liveOffer(market);
  return exchange<OfferResponse>({ response: { status: 200, body: offer }, ...overrides });
}

export function booking(overrides: Partial<BookingResponse> = {}): BookingResponse {
  return {
    id: 'WFW2V-82ZZK-INS',
    status: 'CONFIRMED',
    currency: 'EUR',
    total_price: 162.22,
    total_price_formatted: '€162.22',
    pds_url: 'https://xcover-staging.com/nl/pds/WFW2V-82ZZK-INS',
    coi: { url: 'https://xcover-staging.com/coi/WFW2V-82ZZK-INS' },
    fnol_link: 'https://xcover-staging.com/nl/account/claims/fnol?bookingID=WFW2V-82ZZK-INS&security_token=test',
    ...overrides,
  };
}
