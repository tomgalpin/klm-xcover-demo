import { GET } from '@/app/api/health+api';

const VARS = ['XCOVER_API_KEY', 'XCOVER_API_SECRET', 'XCOVER_PARTNER_CODE', 'XCOVER_BASE_URL', 'XCOVER_SCHEMA'];

afterEach(() => {
  for (const name of VARS) delete process.env[name];
});

describe('GET /api/health', () => {
  test('reports mock mode when no credentials are configured', async () => {
    const body = await GET().json();
    expect(body).toEqual({
      ok: true,
      mode: 'mock',
      configured: {
        XCOVER_API_KEY: false,
        XCOVER_API_SECRET: false,
        XCOVER_PARTNER_CODE: false,
        XCOVER_BASE_URL: false,
        XCOVER_SCHEMA: false,
      },
    });
  });

  test('reports live mode and which variables are set, never their values', async () => {
    process.env.XCOVER_API_KEY = 'key-should-not-leak';
    process.env.XCOVER_API_SECRET = 'secret-should-not-leak';
    process.env.XCOVER_PARTNER_CODE = 'E3CCM';
    const res = GET();
    const text = await res.text();
    expect(JSON.parse(text)).toMatchObject({
      mode: 'live',
      configured: { XCOVER_API_KEY: true, XCOVER_API_SECRET: true, XCOVER_PARTNER_CODE: true, XCOVER_BASE_URL: false },
    });
    expect(text).not.toContain('should-not-leak');
    expect(text).not.toContain('E3CCM');
  });
});
