import { readConfig } from '../config';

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
