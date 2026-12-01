import { XCOVER_ENDPOINTS } from '../endpoints';

const OFFER_ID = '0a5c6b7e-1f2d-4c3b-9a8e-7d6c5b4a3f21';

describe('XCOVER_ENDPOINTS', () => {
  test('create offer asks for content, benefits and tax', () => {
    expect(XCOVER_ENDPOINTS.createOffer('E3CCM')).toBe(
      '/partners/E3CCM/offers/?include_content=true&extra_fields=benefits,tax',
    );
  });

  test('confirm and opt-out target the offer', () => {
    expect(XCOVER_ENDPOINTS.confirmOffer('E3CCM', OFFER_ID)).toBe(`/partners/E3CCM/offers/${OFFER_ID}/confirm/`);
    expect(XCOVER_ENDPOINTS.optOut('E3CCM', OFFER_ID)).toBe(`/partners/E3CCM/offers/${OFFER_ID}/opt_out/`);
  });

  test('encodes every variable, so an ID cannot change the path', () => {
    expect(XCOVER_ENDPOINTS.confirmOffer('A/B', '../../x?y')).toBe('/partners/A%2FB/offers/..%2F..%2Fx%3Fy/confirm/');
    expect(XCOVER_ENDPOINTS.optOut('P', '../other')).toBe('/partners/P/offers/..%2Fother/opt_out/');
    expect(XCOVER_ENDPOINTS.createOffer('P/../Q')).toMatch(/^\/partners\/P%2F..%2FQ\/offers\//);
  });
});
