// Helpers for reading an XCover offer response. Framework-free so they're unit-tested
// against real sandbox fixtures.

import type { Market } from '../booking/itinerary.ts';
import { formatMoney } from '../format.ts';
import type { OfferProduct, OfferResponse, ProductContent } from './types.ts';

/** Content is matched to a product by id, then product config id, then position. */
export function contentFor(offer: OfferResponse, product: OfferProduct, index: number): ProductContent | undefined {
  const items = offer.content?.products ?? [];
  return (
    items.find((c) => c.id === product.id) ??
    items.find((c) => c.product_config_id && c.product_config_id === product.product_config_id) ??
    items[index]
  );
}

/**
 * Formats from the numeric amount in the market's locale, not XCover's `*_formatted`
 * strings (which are en-style, e.g. "€162.22"), so every price on the page matches.
 * Cover Genius's Elements SDK does the same.
 */
export function productPrice(product: OfferProduct, market: Market): string {
  return formatMoney(product.details.finance.price.total_amount, market);
}

