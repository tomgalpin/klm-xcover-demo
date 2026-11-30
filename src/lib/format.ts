import type { Market } from './booking/itinerary';

/** Formats an amount in the market's currency and locale, e.g. `"€ 1.460,22"` or `"£1,180.40"`. */
export function formatMoney(amount: number, market: Market): string {
  return new Intl.NumberFormat(market.locale, { style: 'currency', currency: market.currency }).format(amount);
}

/** Formats a date like `"Fri, 12 Mar 2027"` in the given locale. */
export function formatDate(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(iso),
  );
}

/** The time written in an ISO string (the airport's local time), not the viewer's time zone. */
export function localTime(iso: string): string {
  return iso.slice(11, 16);
}

/** Turns XCover's rich-text HTML into plain text for React Native. */
export function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Turns an XCover content list (`{ benefit_1: "…" }` or an array) into plain strings. */
export function contentList(value: Record<string, string> | string[] | undefined): string[] {
  if (!value) return [];
  return (Array.isArray(value) ? value : Object.values(value)).map(stripHtml).filter(Boolean);
}
