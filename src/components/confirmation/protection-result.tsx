import { StyleSheet, Text } from 'react-native';

import { DetailRow } from '@/components/confirmation/detail-row';
import { Card } from '@/components/ui/card';
import { ExternalLink } from '@/components/ui/external-link';
import { colors } from '@/constants/theme';
import { itineraryFor, MARKETS } from '@/lib/booking/itinerary';
import type { CheckoutResult } from '@/lib/checkout-store';
import { formatMoney } from '@/lib/format';

/** The insurance outcome on the confirmation: protected, pending, failed or declined. */
export function ProtectionResult({ result }: { result: CheckoutResult }) {
  const market = MARKETS[result.marketId];
  const { protection } = result;
  const leadEmail = itineraryFor(result.bookingReference, result.tripId).travellers[0].email;

  switch (protection.status) {
    case 'confirmed': {
      const { booking } = protection;
      return (
        <Card title="✓ Your trip is protected" style={styles.success}>
          <Text style={styles.body}>{protection.productTitle}</Text>
          <DetailRow label="Policy reference" value={booking.id} />
          <DetailRow label="Status" value={booking.status} />
          <DetailRow label="Premium" value={formatMoney(booking.total_price ?? protection.price, market)} />
          <Text style={styles.muted}>
            XCover sends the policy documents to {leadEmail}.
          </Text>
          {booking.pds_url ? <ExternalLink url={booking.pds_url} label="Policy wording (PDS)" /> : null}
          {booking.coi?.url ? <ExternalLink url={booking.coi.url} label="Certificate of insurance" /> : null}
          {booking.fnol_link ? (
            // XCover's claims deep link: the traveller starts a claim already identified.
            <ExternalLink url={booking.fnol_link} label="Make a claim →" />
          ) : null}
        </Card>
      );
    }
    case 'failed':
      return (
        <Card title="Protection could not be added" style={styles.warning}>
          <Text style={styles.body}>
            Your flights are booked. We couldn&apos;t add {protection.productTitle} right now, so you have not been
            charged for it.
          </Text>
          <Text style={styles.muted}>Technical details are in the API inspector below.</Text>
        </Card>
      );
    case 'pending':
      // Confirm got no answer: XCover may have created the policy, so don't say it failed.
      return (
        <Card title="Confirming your protection" style={styles.warning}>
          <Text style={styles.body}>
            Your flights are booked. We couldn&apos;t confirm {protection.productTitle} in time. We&apos;ll check and
            email you; you&apos;ll only be charged for it if it&apos;s confirmed.
          </Text>
          <Text style={styles.muted}>Technical details are in the API inspector below.</Text>
        </Card>
      );
    case 'declined':
      return (
        <Card title="Travel protection">
          <Text style={styles.body}>You chose to travel without protection.</Text>
        </Card>
      );
    case 'unavailable':
      return null;
  }
}

const styles = StyleSheet.create({
  success: { borderColor: colors.success, backgroundColor: colors.successBg },
  warning: { borderColor: colors.warning, backgroundColor: colors.warningBg },
  body: { fontSize: 15, color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted },
});
