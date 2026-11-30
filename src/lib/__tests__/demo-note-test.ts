import { exchange } from '@/test-utils/fixtures';

import { confirmFailureNote, offerFailureNote } from '../demo-note';

describe('offerFailureNote', () => {
  test('explains the offer was hidden and the flights still sold', () => {
    expect(offerFailureNote('XCover returned HTTP 503')).toBe(
      'Create offer failed: XCover returned HTTP 503. The offer was hidden, so the traveller never saw insurance, ' +
        'and the flights were sold without it.',
    );
  });

  test('says when the fault was simulated', () => {
    expect(offerFailureNote('Timed out after 1500ms', exchange({ simulated: 'offer-timeout' }))).toContain(
      'Timed out after 1500ms (simulated demo fault).',
    );
  });
});

describe('confirmFailureNote', () => {
  test('returns null when confirm succeeded', () => {
    expect(confirmFailureNote(exchange({ ok: true }))).toBeNull();
  });

  test('explains an error answer: status, retries, flights kept, not charged', () => {
    const note = confirmFailureNote(
      exchange({ ok: false, attempts: 3, simulated: 'confirm-down', response: { status: 503, body: {} } }),
    );
    expect(note).toBe(
      'Confirm returned HTTP 503 after 3 attempts (simulated demo fault), retried with back-off. ' +
        "The flights stayed booked and the traveller wasn't charged for insurance.",
    );
  });

  test('explains no answer as pending, not failed', () => {
    const note = confirmFailureNote(exchange({ ok: false, attempts: 1, response: null, error: 'Timed out after 5000ms' }));
    expect(note).toBe(
      'Confirm got no answer from XCover (Timed out after 5000ms) after 1 attempt. XCover may have created the ' +
        "policy, so it's shown as pending, not failed; it would be reconciled with the same idempotency key.",
    );
  });

  test('handles no answer without an error message', () => {
    expect(confirmFailureNote(exchange({ ok: false, response: null, error: undefined }))).toContain('(no response)');
  });

  test('explains when our own server did not answer', () => {
    expect(confirmFailureNote(null)).toBe(
      "Our server didn't answer the confirm request, so the outcome is unknown and is shown as pending, not failed.",
    );
  });
});
