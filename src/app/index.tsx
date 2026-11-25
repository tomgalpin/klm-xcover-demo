import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiInspector } from '@/components/api-inspector';
import { CheckoutHeader } from '@/components/checkout/header';
import { MarketSwitcher } from '@/components/checkout/market-switcher';
import { PriceSummary } from '@/components/checkout/price-summary';
import {
  contentFor,
  ProtectionOffer,
  type OfferState,
  type Selection,
} from '@/components/checkout/protection-offer';
import { TripSummary } from '@/components/checkout/trip-summary';
import { Button } from '@/components/ui';
import { colors, maxContentWidth, spacing } from '@/constants/theme';
import { confirmProtection, declineProtection, fetchOffer } from '@/lib/api';
import { itineraryFor, MARKETS, type MarketId } from '@/lib/booking/itinerary';
import { checkoutStore, useCheckoutState, type CheckoutResult } from '@/lib/checkout-store';
import { formatMoney } from '@/lib/format';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Stand-in for an Adyen authorisation; returns a pspReference-style id. */
async function simulateAdyenPayment(): Promise<string> {
  await delay(700);
  return `PSP${Math.random().toString(36).slice(2, 12).toUpperCase()}`;
}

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
  return <Checkout key={bookingReference} bookingReference={bookingReference} />;
}

function Checkout({ bookingReference }: { bookingReference: string }) {
  const { exchanges } = useCheckoutState();
  const [marketId, setMarketId] = useState<MarketId>('NL');
  const [offerState, setOfferState] = useState<OfferState>({ status: 'loading' });
  const [selection, setSelection] = useState<Selection>(null);
  const [mode, setMode] = useState<'live' | 'mock' | null>(null);
  const [paying, setPaying] = useState(false);
  const [showRequired, setShowRequired] = useState(false);
  // One idempotency key per offer: a double-tap or retry of "Pay" can't create a second policy.
  const idempotencyKey = useRef(randomUUID());

  const market = MARKETS[marketId];
  const itinerary = itineraryFor(bookingReference);

  function changeMarket(next: MarketId) {
    if (next === marketId) return;
    // A new market means a new offer: reset the choice and the idempotency key.
    setMarketId(next);
    setOfferState({ status: 'loading' });
    setSelection(null);
    setShowRequired(false);
    idempotencyKey.current = randomUUID();
  }

  useEffect(() => {
    let cancelled = false;
    fetchOffer(marketId, bookingReference)
      .then((exchange) => {
        if (cancelled) return;
        checkoutStore.logExchange(exchange);
        setMode(exchange.source);
        const offer = exchange.ok ? exchange.response?.body : undefined;
        setOfferState(offer?.products?.length ? { status: 'ready', offer } : { status: 'unavailable' });
      })
      .catch(() => {
        if (!cancelled) setOfferState({ status: 'unavailable' });
      });

    return () => {
      cancelled = true;
    };
  }, [marketId, bookingReference]);

  const offer = offerState.status === 'ready' ? offerState.offer : null;
  const productIndex = offer ? offer.products.findIndex((p) => p.id === selection) : -1;
  const selectedProduct = offer && productIndex >= 0 ? offer.products[productIndex] : null;
  const protectionLine =
    offer && selectedProduct
      ? {
          title: contentFor(offer, selectedProduct, productIndex)?.title ?? 'Travel protection',
          amount: selectedProduct.details.finance.price.total_amount,
        }
      : null;
  const total = market.fareTotal + (protectionLine?.amount ?? 0);

  async function pay() {
    if (offer && selection === null) {
      setShowRequired(true);
      return;
    }
    setPaying(true);
    try {
      const paymentReference = await simulateAdyenPayment();
      let protection: CheckoutResult['protection'] = { status: 'unavailable' };

      if (offer && selectedProduct && protectionLine) {
        // Confirm only after payment succeeds.
        const exchange = await confirmProtection({
          marketId,
          bookingReference,
          offerId: offer.id,
          quoteIds: [selectedProduct.id],
          idempotencyKey: idempotencyKey.current,
          paymentReference,
          totalPrice: protectionLine.amount,
        }).catch((err: unknown) => {
          protection = { status: 'failed', productTitle: protectionLine.title, price: protectionLine.amount, reason: String(err) };
          return null;
        });
        if (exchange) {
          checkoutStore.logExchange(exchange);
          const booking = exchange.response?.body;
          protection =
            exchange.ok && booking?.id
              ? { status: 'confirmed', productTitle: protectionLine.title, price: protectionLine.amount, booking }
              : {
                  status: 'failed',
                  productTitle: protectionLine.title,
                  price: protectionLine.amount,
                  reason: exchange.error ?? 'Unknown error',
                };
        }
      } else if (offer && selection === 'declined') {
        // Recording the decline is best-effort; it never affects the flight booking.
        const exchange = await declineProtection(offer.id).catch(() => null);
        if (exchange) checkoutStore.logExchange(exchange);
        protection = { status: 'declined' };
      }

      checkoutStore.setResult({ marketId, bookingReference, paymentReference, fareTotal: market.fareTotal, protection });
      router.push('/confirmation');
    } finally {
      setPaying(false);
    }
  }

  return (
    <View style={styles.screen}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.brandDark }}>
        <CheckoutHeader mode={mode} />
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.column}>
          <MarketSwitcher value={marketId} onChange={changeMarket} />
          <TripSummary itinerary={itinerary} market={market} />
          <ProtectionOffer
            state={offerState}
            market={market}
            selection={selection}
            onSelect={(next) => {
              setSelection(next);
              setShowRequired(false);
            }}
            showRequired={showRequired}
            orderTotal={formatMoney(market.fareTotal, market)}
          />
          <PriceSummary market={market} fareTotal={market.fareTotal} protection={protectionLine} />
          <Button
            label={paying ? 'Processing payment…' : `Pay ${formatMoney(total, market)}`}
            onPress={pay}
            disabled={paying || offerState.status === 'loading'}
          />
          <Text style={styles.footnote}>
            Prototype for a Cover Genius case study. Payments are simulated (Adyen); insurance calls go to the XCover
            API{mode === 'mock' ? ' (currently mock mode: no sandbox credentials configured)' : ''}.
          </Text>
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
  footnote: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
});
