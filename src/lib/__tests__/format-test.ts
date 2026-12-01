import { MARKETS } from '../booking/itinerary';
import { contentList, formatDate, formatMoney, localTime, stripHtml } from '../format';

describe('formatMoney', () => {
  test('uses Dutch conventions for the NL market', () => {
    expect(formatMoney(1460.22, MARKETS.NL)).toBe('€ 1.460,22');
  });

  test('uses British conventions for the UK market', () => {
    expect(formatMoney(1180.4, MARKETS.GB)).toBe('£1,180.40');
  });

  test('uses Swedish conventions for the Swedish market (kronor after the amount)', () => {
    expect(formatMoney(14950, MARKETS.SE)).toBe('14\u00a0950,00\u00a0kr');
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

  test('uses the airport-local date, matching the local time shown next to it', () => {
    // 23:30 in New York is already the next day in Europe and Asia; the date must stay the 20th.
    expect(formatDate('2027-03-20T23:30:00-04:00', 'en-GB')).toBe('Sat, 20 Mar 2027');
    expect(formatDate('2027-03-21T00:30:00+09:00', 'en-GB')).toBe('Sun, 21 Mar 2027');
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

  test('decodes named and numeric entities XCover may send', () => {
    expect(stripHtml('Don&#39;t worry &quot;now&quot; &lt;3 &euro;5 &pound;4 &#x27;ok&#x27; &apos;x&apos;')).toBe(
      'Don\'t worry "now" <3 €5 £4 \'ok\' \'x\'',
    );
  });

  test('decodes &amp; last, so an escaped entity is shown, not decoded twice', () => {
    expect(stripHtml('&amp;lt;b&amp;gt;')).toBe('&lt;b&gt;');
  });

  test('leaves unknown entities untouched', () => {
    expect(stripHtml('a &unknown; b')).toBe('a &unknown; b');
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
