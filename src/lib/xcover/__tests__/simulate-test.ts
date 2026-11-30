import { FAULTS, faultFetch, isFault } from '../simulate';

describe('isFault', () => {
  test.each(FAULTS)('accepts %s', (fault) => {
    expect(isFault(fault)).toBe(true);
  });

  test.each(['offer-slow', '', null, undefined, 1])('rejects %p', (value) => {
    expect(isFault(value)).toBe(false);
  });
});

describe('faultFetch', () => {
  test('offer-timeout never answers until the request is aborted', async () => {
    const controller = new AbortController();
    const pending = faultFetch('offer-timeout')('https://x', { signal: controller.signal });
    let settled = false;
    pending.catch(() => {}).finally(() => (settled = true));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(settled).toBe(false);

    controller.abort(new Error('stop'));
    await expect(pending).rejects.toThrow('stop');
  });

  test('offer-timeout rejects at once if the signal is already aborted', async () => {
    const controller = new AbortController();
    controller.abort(new Error('already'));
    await expect(faultFetch('offer-timeout')('https://x', { signal: controller.signal })).rejects.toThrow('already');
  });

  test.each(['offer-down', 'confirm-down'] as const)('%s answers 503 with a JSON error body', async (fault) => {
    const response = await faultFetch(fault)('https://x');
    expect(response.status).toBe(503);
    expect(response.headers.get('Content-Type')).toBe('application/json');
    await expect(response.json()).resolves.toEqual({
      type: 'service_unavailable',
      message: 'Simulated XCover outage (demo)',
    });
  });
});
