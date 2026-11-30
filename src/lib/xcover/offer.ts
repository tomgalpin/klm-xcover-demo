/** Helpers for reading an XCover create-offer response. */

import type { Market } from '../booking/itinerary.ts';
import { formatMoney } from '../format.ts';
import type { OfferProduct, OfferResponse, ProductContent } from './types.ts';

/**
 * Finds a product's display content (title, benefits…).
 * Matched by id, then `product_config_id`, then position.
 */
export function contentFor(offer: OfferResponse, product: OfferProduct, index: number): ProductContent | undefined {
  const items = offer.content?.products ?? [];
  return (
    items.find((c) => c.id === product.id) ??
    items.find((c) => c.product_config_id && c.product_config_id === product.product_config_id) ??
    items[index]
  );
}

/**
 * Formats a product's total premium (for all travellers) in the market's locale.
 * Uses the numeric amount, not XCover's English-style `*_formatted` string.
 */
export function productPrice(product: OfferProduct, market: Market): string {
  return formatMoney(product.details.finance.price.total_amount, market);
}
