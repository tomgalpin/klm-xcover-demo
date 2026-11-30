import { readConfig } from '@/lib/xcover/config';

/** `GET /api/health` reports live or mock mode and which env vars are set, never their values. */
export function GET() {
  const vars = ['XCOVER_API_KEY', 'XCOVER_API_SECRET', 'XCOVER_PARTNER_CODE', 'XCOVER_BASE_URL'];
  const configured = Object.fromEntries(vars.map((name) => [name, Boolean(process.env[name])]));
  return Response.json({ ok: true, mode: readConfig() ? 'live' : 'mock', configured });
}
