import { configStatus, readConfig } from '../config';

const complete = { XCOVER_API_KEY: 'k', XCOVER_API_SECRET: 's', XCOVER_PARTNER_CODE: 'P' };

describe('readConfig', () => {
  test('returns null (mock mode) when there are no credentials', () => {
    expect(readConfig({})).toBeNull();
  });

  test.each(['XCOVER_API_KEY', 'XCOVER_API_SECRET', 'XCOVER_PARTNER_CODE'])(
    'returns null when %s is missing or empty',
    (name) => {
      expect(readConfig({ ...complete, [name]: undefined })).toBeNull();
      expect(readConfig({ ...complete, [name]: '' })).toBeNull();
    },
  );

  test('defaults the base URL to production and omits an unset schema', () => {
    expect(readConfig(complete)).toEqual({
      apiKey: 'k',
      secret: 's',
      partnerCode: 'P',
      baseUrl: 'https://api.xcover.com/x',
    });
  });

  test('uses the configured base URL and offer schema', () => {
    expect(
      readConfig({
        ...complete,
        XCOVER_BASE_URL: 'https://api.xcover-staging.com/xcover',
        XCOVER_SCHEMA: 'travel-cse-interview',
      }),
    ).toEqual({
      apiKey: 'k',
      secret: 's',
      partnerCode: 'P',
      baseUrl: 'https://api.xcover-staging.com/xcover',
      schema: 'travel-cse-interview',
    });
  });

  test('reads process.env by default', () => {
    const saved = { ...process.env };
    Object.assign(process.env, complete);
    try {
      expect(readConfig()?.partnerCode).toBe('P');
    } finally {
      process.env = saved;
    }
  });
});

describe('configStatus', () => {
  test('reports mock mode and which variables are set, as booleans only', () => {
    expect(configStatus({ XCOVER_API_KEY: 'k', XCOVER_SCHEMA: 'travel-cse-interview' })).toEqual({
      mode: 'mock',
      configured: {
        XCOVER_API_KEY: true,
        XCOVER_API_SECRET: false,
        XCOVER_PARTNER_CODE: false,
        XCOVER_BASE_URL: false,
        XCOVER_SCHEMA: true,
      },
    });
  });

  test('reports live mode when the credentials are complete, without leaking values', () => {
    const status = configStatus({ ...complete, XCOVER_API_SECRET: 'super-secret' });
    expect(status.mode).toBe('live');
    expect(JSON.stringify(status)).not.toContain('super-secret');
  });
});
