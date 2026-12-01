import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CheckoutHeader } from '@/components/checkout/header';
import { CheckoutView } from '@/components/checkout/checkout-view';
import { colors } from '@/constants/theme';
import { checkoutStore, useCheckoutState } from '@/lib/checkout-store';

/** Route `/`: creates the booking (PNR) on the client, then shows the checkout for it. */
export default function CheckoutScreen() {
  const { bookingReference } = useCheckoutState();

  // Create the booking (PNR) on the client only, standing in for the PSS.
  useEffect(() => {
    if (!bookingReference) checkoutStore.reset();
  }, [bookingReference]);

  if (!bookingReference) {
    return (
      <View style={styles.screen}>
        <SafeAreaView edges={['top']} style={{ backgroundColor: colors.brandDark }}>
          <CheckoutHeader mode={null} />
        </SafeAreaView>
      </View>
    );
  }
  // Keyed by PNR: a new booking remounts the checkout with fresh state.
  return <CheckoutView key={bookingReference} bookingReference={bookingReference} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
