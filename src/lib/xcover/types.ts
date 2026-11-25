// XCover Offers API types, limited to the fields this prototype uses.
// Field names follow https://partner-docs.covergenius.com/offers/api/reference.
// Check them against real sandbox responses once credentials arrive.

export type XCoverConfig = {
  apiKey: string;
  secret: string;
  partnerCode: string;
  baseUrl: string;
  schema?: string; // offer schema id from the CSE (e.g. "travel-cse-interview")
};

export type Customer = {
  currency: string; // ISO 4217, e.g. "EUR"
  language: string; // e.g. "nl", "en"
  country: string; // ISO 3166-1 alpha-2, e.g. "NL"
  email?: string;
};

export type CreateOfferRequest = {
  schema?: string; // offer schema id from the CSE; omitted → partner default schema
  customer: Customer;
  context: Record<string, unknown>; // travel fields, defined by the offer schema
  partner?: {
    transaction_id?: string;
    metadata?: Record<string, unknown>;
  };
};

export type Price = {
  total_amount: number;
  total_amount_formatted?: string;
  total_amount_without_tax?: number;
};

export type OfferProduct = {
  id: string; // quote id, sent back on confirm
  product_config_id?: string;
  type?: string;
  details: {
    start_date?: string;
    end_date?: string;
    pds_url?: string;
    finance: { price: Price };
  };
};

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

export type OfferResponse = {
  id: string; // offer id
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

export type Insured = {
  first_name: string;
  last_name: string;
  birth_date?: string; // YYYY-MM-DD
};

export type ConfirmOfferRequest = {
  quotes: { id: string; insured?: Insured[] }[];
  policyholder: {
    first_name: string;
    last_name: string;
    email: string;
    country: string;
  };
  partner_transaction_id?: string;
  payment_details?: { provider: string; transaction_id: string };
};

export type BookingResponse = {
  id: string; // booking id, format XXXXX-XXXXX-INS
  status: string; // "CONFIRMED" on success
  currency: string;
  total_price: number;
  total_price_formatted?: string;
  pds_url?: string;
  coi?: { url?: string };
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
