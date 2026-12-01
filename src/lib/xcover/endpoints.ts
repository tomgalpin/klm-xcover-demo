/**
 * XCover Offers API paths, relative to the base URL (`XCOVER_BASE_URL`).
 * Every variable is URL-encoded, so an ID can never change the path (path-injection guard).
 * @see https://partner-docs.covergenius.com/offers/api/reference
 */

const offers = (partnerCode: string) => `/partners/${encodeURIComponent(partnerCode)}/offers/`;

export const XCOVER_ENDPOINTS = {
  /** Create an offer, with display content, benefits and tax in the response. */
  createOffer: (partnerCode: string) => `${offers(partnerCode)}?include_content=true&extra_fields=benefits,tax`,
  /** Confirm the chosen quotes after payment (creates the policy). */
  confirmOffer: (partnerCode: string, offerId: string) =>
    `${offers(partnerCode)}${encodeURIComponent(offerId)}/confirm/`,
  /** Record that the traveller declined the offer. */
  optOut: (partnerCode: string, offerId: string) => `${offers(partnerCode)}${encodeURIComponent(offerId)}/opt_out/`,
};
