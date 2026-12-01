import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CheckoutHeader } from '@/components/checkout/header';
import { DemoNote } from '@/components/checkout/demo-note';
import { DetailRow } from '@/components/confirmation/detail-row';
import { ProtectionResult } from '@/components/confirmation/protection-result';
import { ApiInspector } from '@/components/inspector/api-inspector';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { colors, maxContentWidth, spacing } from '@/constants/theme';
import { itineraryFor, MARKETS } from '@/lib/booking/itinerary';
import { checkoutStore, useCheckoutState, type CheckoutResult } from '@/lib/checkout-store';
import { formatMoney } from '@/lib/format';

function startOver() {
  checkoutStore.reset();
  router.replace('/');
}

function flightNumbers(result: CheckoutResult): string {
  const { outbound, inbound } = itineraryFor(result.bookingReference, result.tripId);
  return inbound ? `${outbound.flightNumber} / ${inbound.flightNumber}` : outbound.flightNumber;
}

/** The confirmation: the booking, the insurance outcome, any demo note and the API inspector. */
export function ConfirmationView() {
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
                <DetailRow label="Booking reference" value={result.bookingReference} />
                <DetailRow label="Flights" value={flightNumbers(result)} />
                <DetailRow label="Payment reference (Adyen)" value={result.paymentReference} />
                <DetailRow label="Total paid" value={formatMoney(result.fareTotal + insurancePaid, market)} />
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
  body: { fontSize: 15, color: colors.text },
});
