/**
 * XCover Offers API types, limited to the fields this prototype uses.
 * Checked against real sandbox responses (see `fixtures/`).
 *
 * @see https://partner-docs.covergenius.com/offers/api/reference
 */

/** Credentials and settings for the XCover API (see `readConfig`). */
export type XCoverConfig = {
  apiKey: string;
  secret: string;
  partnerCode: string;
  baseUrl: string;
  /** Offer schema id from the CSE, e.g. `"travel-cse-interview"`. */
  schema?: string;
};

/** Where the traveller is buying from; sets currency and content language. */
export type Customer = {
  /** ISO 4217, e.g. `"EUR"`. */
  currency: string;
  /** e.g. `"nl"`, `"en"`. */
  language: string;
  /** ISO 3166-1 alpha-2, e.g. `"NL"`. */
  country: string;
  email?: string;
};

/** Body of `POST /partners/{code}/offers/`. */
export type CreateOfferRequest = {
  /** Offer schema id; omitted means the partner's default schema. */
  schema?: string;
  customer: Customer;
  /** Trip details; the fields are defined by the offer schema (see `travel-context.ts`). */
  context: Record<string, unknown>;
  partner?: {
    transaction_id?: string;
    metadata?: Record<string, unknown>;
  };
};

/** A price. `total_amount` is what the traveller pays. */
export type Price = {
  total_amount: number;
  total_amount_formatted?: string;
  total_amount_without_tax?: number;
};

/** One product in an offer, with its price. */
export type OfferProduct = {
  /** The quote id; send it back on confirm. */
  id: string;
  product_config_id?: string;
  type?: string;
  details: {
    start_date?: string;
    end_date?: string;
    pds_url?: string;
    finance: { price: Price };
  };
};

/** Display copy for a product. Text fields can contain HTML. */
export type ProductContent = {
  id?: string;
  product_config_id?: string;
  title: string;
  description?: string;
  benefits?: Record<string, string> | string[];
  exclusions?: Record<string, string> | string[];
  inclusions?: Record<string, string> | string[];
  disclaimer?: string;
};

/** Response of create offer: products (prices) plus display content. */
export type OfferResponse = {
  id: string;
  currency: string;
  products: OfferProduct[];
  content?: {
    locale?: string;
    title?: string;
    heading?: string;
    sub_heading?: string;
    description?: string;
    disclaimer?: string;
    positive_cta?: string;
    negative_cta?: string;
    /** Shown when the traveller declines; may contain an {order_total} placeholder. */
    negative_cta_warning?: string;
    required_message?: string;
    credibility_message?: string;
    price_unit?: string;
    products?: ProductContent[];
  };
  errors?: Record<string, unknown>;
};

/** A traveller covered by the policy. */
export type Insured = {
  first_name: string;
  last_name: string;
  /** `YYYY-MM-DD`. */
  birth_date?: string;
};

/** Body of `POST /partners/{code}/offers/{id}/confirm/`. */
export type ConfirmOfferRequest = {
  quotes: { id: string; insured?: Insured[] }[];
  policyholder: {
    first_name: string;
    last_name: string;
    email: string;
    country: string;
  };
  /** Must be unique per policy; we use the PNR. */
  partner_transaction_id?: string;
  /** Not sent: KLM collects payment itself, and XCover rejects `"adyen"` as a provider. */
  payment_details?: { provider: string; transaction_id: string };
};

/** Response of confirm: the policy. */
export type BookingResponse = {
  /** Policy reference, format `XXXXX-XXXXX-INS`. */
  id: string;
  /** `"CONFIRMED"` on success. */
  status: string;
  currency: string;
  total_price: number;
  total_price_formatted?: string;
  pds_url?: string;
  coi?: { url?: string };
  /** Deep link into XCover's claims form for this policy ("first notice of loss"). */
  fnol_link?: string;
};

/** One request/response exchange, as shown in the API inspector. Never contains secrets. */
export type ApiExchange<T = unknown> = {
  label: string;
  request: {
    method: string;
    url: string;
    headers: Record<string, string>;
    body?: unknown;
  };
  response: { status: number; body: T } | null;
  ok: boolean;
  error?: string;
  latencyMs: number;
  attempts: number;
  source: 'live' | 'mock';
  /** Set when a demo fault was injected (see simulate.ts); never set in normal operation. */
  simulated?: string;
  timestamp: string;
};
