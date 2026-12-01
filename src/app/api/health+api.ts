import { configStatus } from '@/lib/xcover/config';

/** `GET /api/health` reports live or mock mode and which env vars are set, never their values. */
export function GET() {
  return Response.json({ ok: true, ...configStatus() });
}
