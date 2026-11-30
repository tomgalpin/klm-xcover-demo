/**
 * Presenter notes explaining how the checkout handled an XCover error.
 * Built from the actual exchange (status, attempts, error), so they're always true.
 * Shown on the confirmation screen only, never as traveller-facing copy.
 */

import type { ApiExchange } from './xcover/types';

const simulated = (exchange?: ApiExchange | null) => (exchange?.simulated ? ' (simulated demo fault)' : '');

const attempts = (count: number) => `${count} attempt${count === 1 ? '' : 's'}`;

/** Note for an offer that was hidden because create offer failed. */
export function offerFailureNote(reason: string, exchange?: ApiExchange | null): string {
  return (
    `Create offer failed: ${reason}${simulated(exchange)}. The offer was hidden, so the traveller never ` +
    'saw insurance, and the flights were sold without it.'
  );
}

/**
 * Note for a confirm that didn't succeed, or `null` if it did.
 * `exchange` is `null` when our own server couldn't be reached.
 */
export function confirmFailureNote(exchange: ApiExchange | null): string | null {
  if (!exchange) {
    return "Our server didn't answer the confirm request, so the outcome is unknown and is shown as pending, not failed.";
  }
  if (exchange.ok) return null;
  if (!exchange.response) {
    return (
      `Confirm got no answer from XCover (${exchange.error ?? 'no response'}) after ${attempts(exchange.attempts)}` +
      `${simulated(exchange)}. XCover may have created the policy, so it's shown as pending, not failed; ` +
      'it would be reconciled with the same idempotency key.'
    );
  }
  return (
    `Confirm returned HTTP ${exchange.response.status} after ${attempts(exchange.attempts)}${simulated(exchange)}, ` +
    "retried with back-off. The flights stayed booked and the traveller wasn't charged for insurance."
  );
}
