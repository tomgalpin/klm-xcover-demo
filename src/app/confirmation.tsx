import { router } from 'expo-router';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiInspector } from '@/components/api-inspector';
import { CheckoutHeader } from '@/components/checkout/header';
import { DemoNote } from '@/components/checkout/demo-note';
import { Button, Card } from '@/components/ui';
import { colors, maxContentWidth, spacing } from '@/constants/theme';
import { itineraryFor, MARKETS } from '@/lib/booking/itinerary';
import { checkoutStore, useCheckoutState, type CheckoutResult } from '@/lib/checkout-store';
import { formatMoney } from '@/lib/format';

function startOver() {
  checkoutStore.reset();
  router.replace('/');
}

function ProtectionResult({ result }: { result: CheckoutResult }) {
  const market = MARKETS[result.marketId];
  const { protection } = result;
  const leadEmail = itineraryFor(result.bookingReference, result.tripId).travellers[0].email;

  switch (protection.status) {
    case 'confirmed': {
      const { booking } = protection;
      return (
        <Card title="✓ Your trip is protected" style={styles.success}>
          <Text style={styles.body}>{protection.productTitle}</Text>
          <Row label="Policy reference" value={booking.id} />
          <Row label="Status" value={booking.status} />
          <Row label="Premium" value={formatMoney(booking.total_price ?? protection.price, market)} />
          <Text style={styles.muted}>
            XCover sends the policy documents to {leadEmail}.
          </Text>
          {booking.pds_url ? (
            <Text style={styles.link} onPress={() => Linking.openURL(booking.pds_url!)}>
              Policy wording (PDS)
            </Text>
          ) : null}
          {booking.coi?.url ? (
            <Text style={styles.link} onPress={() => Linking.openURL(booking.coi!.url!)}>
              Certificate of insurance
            </Text>
          ) : null}
          {booking.fnol_link ? (
            // XCover's claims deep link: the traveller starts a claim already identified.
            <Text style={styles.link} onPress={() => Linking.openURL(booking.fnol_link!)}>
              Make a claim →
            </Text>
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

function flightNumbers(result: CheckoutResult): string {
  const { outbound, inbound } = itineraryFor(result.bookingReference, result.tripId);
  return inbound ? `${outbound.flightNumber} / ${inbound.flightNumber}` : outbound.flightNumber;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export default function ConfirmationScreen() {
  const { result, exchanges } = useCheckoutState();
  const market = result ? MARKETS[result.marketId] : null;
  const insurancePaid = result?.protection.status === 'confirmed' ? result.protection.price : 0;

  return (
    <View style={styles.screen}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.brandDark }}>
        <CheckoutHeader mode={exchanges[0]?.source ?? null} />
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.column}>
          {result && market ? (
            <>
              <Card title="Booking confirmed">
                <Row label="Booking reference" value={result.bookingReference} />
                <Row label="Flights" value={flightNumbers(result)} />
                <Row label="Payment reference (Adyen)" value={result.paymentReference} />
                <Row label="Total paid" value={formatMoney(result.fareTotal + insurancePaid, market)} />
              </Card>
              <ProtectionResult result={result} />
              {result.demoNote ? <DemoNote note={result.demoNote} /> : null}
            </>
          ) : (
            <Card title="No booking yet">
              <Text style={styles.body}>Start a booking to see the confirmation.</Text>
            </Card>
          )}
          <Button label="Start a new booking" onPress={startOver} variant="secondary" />
          <ApiInspector exchanges={exchanges} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: 48 },
  column: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', gap: spacing.lg },
  success: { borderColor: colors.success, backgroundColor: colors.successBg },
  warning: { borderColor: colors.warning, backgroundColor: colors.warningBg },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  value: { fontSize: 14, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted },
  link: { fontSize: 14, color: colors.brand, textDecorationLine: 'underline' },
});
