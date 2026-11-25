import type { Market } from './booking/itinerary';

export function formatMoney(amount: number, market: Market): string {
  return new Intl.NumberFormat(market.locale, { style: 'currency', currency: market.currency }).format(amount);
}

export function formatDate(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(iso),
  );
}

/** Local time as printed in the ISO string (the airport's local time), not the viewer's. */
export function localTime(iso: string): string {
  return iso.slice(11, 16);
}

/** XCover content strings can contain rich-text HTML (<p data-block-key=…>); render as plain text. */
export function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/** XCover content lists come as { benefit_1: "…" } objects or arrays; normalise to plain strings. */
export function contentList(value: Record<string, string> | string[] | undefined): string[] {
  if (!value) return [];
  return (Array.isArray(value) ? value : Object.values(value)).map(stripHtml).filter(Boolean);
}
