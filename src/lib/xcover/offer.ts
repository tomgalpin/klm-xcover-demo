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

export function productPrice(product: OfferProduct, market: Market): string {
  const { price } = product.details.finance;
  return price.total_amount_formatted ?? formatMoney(price.total_amount, market);
}

