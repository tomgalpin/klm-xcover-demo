// XCover request signing (HTTP Signature, HMAC-SHA512).
// Spec: https://partner-docs.covergenius.com/offers/api/authentication
//
// Uses Web Crypto (globalThis.crypto.subtle) rather than node:crypto so the same
// code runs in Node, Expo API routes and edge runtimes.

/** RFC 7231 HTTP date with a zero-padded day, e.g. "Mon, 02 Nov 2026 09:05:07 GMT". */
export function httpDate(date: Date = new Date()): string {
  return date.toUTCString();
}

function toBase64(bytes: ArrayBuffer): string {
  // Standard RFC 4648 base64 ("+" and "/"), NOT the URL-safe variant: XCover rejects
  // URL-safe output with "Signature string does not match!".
  let binary = '';
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Signs `date: <date>` with the API secret and returns the URL-encoded base64 signature. */
export async function createSignature(secret: string, date: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-512' },
    false,
    ['sign'],
  );
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(`date: ${date}`));
  return encodeURIComponent(toBase64(digest));
}

/** Builds the auth headers for one request. A fresh signature is required per request. */
export async function authHeaders(
  apiKey: string,
  secret: string,
  now: Date = new Date(),
): Promise<Record<string, string>> {
  const date = httpDate(now);
  const signature = await createSignature(secret, date);
  return {
    'X-Api-Key': apiKey,
    Date: date,
    Authorization: `Signature keyId="${apiKey}",algorithm="hmac-sha512",signature="${signature}"`,
  };
}
