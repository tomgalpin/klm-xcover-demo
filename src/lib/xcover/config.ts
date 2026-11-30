import type { XCoverConfig } from './types.ts';

/**
 * Reads XCover credentials from server-side env vars (`XCOVER_*`, never `EXPO_PUBLIC_*`).
 * Returns `null` if any are missing, which puts the app in labelled mock mode.
 */
export function readConfig(env: Record<string, string | undefined> = process.env): XCoverConfig | null {
  const apiKey = env.XCOVER_API_KEY;
  const secret = env.XCOVER_API_SECRET;
  const partnerCode = env.XCOVER_PARTNER_CODE;
  const baseUrl = env.XCOVER_BASE_URL || 'https://api.xcover.com/x';
  const schema = env.XCOVER_SCHEMA || undefined;
  if (!apiKey || !secret || !partnerCode) return null;
  return { apiKey, secret, partnerCode, baseUrl, ...(schema ? { schema } : {}) };
}
