import { isUuid } from '@/lib/validation';
import { optOut } from '@/lib/xcover/service';

/** `POST /api/opt-out` with `{ offerId }` (a UUID) records that the traveller declined protection. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  if (!isUuid(body?.offerId)) {
    return Response.json({ error: 'offerId must be a UUID' }, { status: 400 });
  }

  const exchange = await optOut(body.offerId);
  
  return Response.json({ exchange });
}
