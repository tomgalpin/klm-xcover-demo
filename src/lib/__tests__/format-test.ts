import { MARKETS } from '../booking/itinerary';
import { contentList, formatDate, formatMoney, localTime, stripHtml } from '../format';

describe('formatMoney', () => {
  test('uses Dutch conventions for the NL market', () => {
    expect(formatMoney(1460.22, MARKETS.NL)).toBe('€ 1.460,22');
  });

  test('uses British conventions for the UK market', () => {
    expect(formatMoney(1180.4, MARKETS.GB)).toBe('£1,180.40');
  });

  test('always shows two decimals', () => {
    expect(formatMoney(1298, MARKETS.NL)).toBe('€ 1.298,00');
  });
});

describe('formatDate', () => {
  test('formats in the market locale', () => {
    expect(formatDate('2027-03-12T10:15:00+01:00', 'en-GB')).toBe('Fri, 12 Mar 2027');
    expect(formatDate('2027-03-12T10:15:00+01:00', 'nl-NL')).toBe('vr 12 mrt 2027');
  });
});

describe('localTime', () => {
  test('shows the airport-local time written in the ISO string, whatever the viewer’s time zone', () => {
    expect(localTime('2027-03-12T12:35:00-05:00')).toBe('12:35');
    expect(localTime('2027-03-21T07:05:00+01:00')).toBe('07:05');
  });
});

describe('stripHtml', () => {
  test('removes tags, decodes common entities and collapses whitespace', () => {
    expect(stripHtml('<p data-block-key="x">Up to &amp; incl.</p><p></p>')).toBe('Up to & incl.');
    expect(stripHtml('<b>Trip</b>&nbsp;&nbsp;delay\n cover')).toBe('Trip delay cover');
  });

  test('keeps plain text as it is', () => {
    expect(stripHtml('No markup here')).toBe('No markup here');
  });
});

describe('contentList', () => {
  test('reads XCover’s { benefit_1, benefit_2 } objects in order', () => {
    expect(contentList({ benefit_1: '<p>One</p>', benefit_2: 'Two' })).toEqual(['One', 'Two']);
  });

  test('reads arrays', () => {
    expect(contentList(['<p>One</p>', 'Two'])).toEqual(['One', 'Two']);
  });

  test('drops entries that are empty once the markup is removed', () => {
    expect(contentList({ a: '<p></p>', b: 'Kept' })).toEqual(['Kept']);
  });

  test('returns an empty list when there is no content', () => {
    expect(contentList(undefined)).toEqual([]);
  });
});
