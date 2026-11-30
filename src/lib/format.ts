import type { Market } from './booking/itinerary';

/** Formats an amount in the market's currency and locale, e.g. `"€ 1.460,22"` or `"£1,180.40"`. */
export function formatMoney(amount: number, market: Market): string {
  return new Intl.NumberFormat(market.locale, { style: 'currency', currency: market.currency }).format(amount);
}

/**
 * Formats the date written in an ISO string (the airport's local date), like `"Fri, 12 Mar 2027"`.
 * Uses the date part only, so it matches {@link localTime} whatever the viewer's time zone.
 */
export function formatDate(iso: string, locale: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/** The time written in an ISO string (the airport's local time), not the viewer's time zone. */
export function localTime(iso: string): string {
  return iso.slice(11, 16);
}

const ENTITIES: Record<string, string> = { nbsp: ' ', quot: '"', apos: "'", lt: '<', gt: '>', euro: '€', pound: '£' };

/** Turns XCover's rich-text HTML into plain text for React Native. */
export function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&([a-z]+);/gi, (entity, name: string) => ENTITIES[name.toLowerCase()] ?? entity)
    .replace(/&amp;/g, '&') // last, so "&amp;lt;" becomes "&lt;", not "<"
    .replace(/\s+/g, ' ')
    .trim();
}

/** Turns an XCover content list (`{ benefit_1: "…" }` or an array) into plain strings. */
export function contentList(value: Record<string, string> | string[] | undefined): string[] {
  if (!value) return [];
  return (Array.isArray(value) ? value : Object.values(value)).map(stripHtml).filter(Boolean);
}
