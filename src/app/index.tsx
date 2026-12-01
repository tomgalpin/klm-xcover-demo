import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiInspector } from '@/components/api-inspector';
import { CheckoutHeader } from '@/components/checkout/header';
import { DemoControls } from '@/components/checkout/demo-controls';
import { MarketSwitcher } from '@/components/checkout/market-switcher';
import { PriceSummary } from '@/components/checkout/price-summary';
import {
  contentFor,
  ProtectionOffer,
  type OfferState,
  type Selection,
} from '@/components/checkout/protection-offer';
import { TripSummary } from '@/components/checkout/trip-summary';
import { TripSwitcher } from '@/components/checkout/trip-switcher';
import { Button } from '@/components/ui';
import { colors, maxContentWidth, spacing } from '@/constants/theme';
import { confirmProtection, declineProtection, fetchOffer } from '@/lib/api';
import { itineraryFor, MARKETS, type MarketId, type TripId } from '@/lib/booking/itinerary';
import { checkoutStore, useCheckoutState, type CheckoutResult } from '@/lib/checkout-store';
import { confirmFailureNote, offerFailureNote } from '@/lib/demo-note';
import { formatMoney } from '@/lib/format';
import type { Fault } from '@/lib/xcover/simulate';
import type { ApiExchange, OfferResponse } from '@/lib/xcover/types';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** How long to wait after a trip, market or fault change before requesting a new offer. */
const OFFER_DEBOUNCE_MS = 250;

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
  const [tripId, setTripId] = useState<TripId>('NYC');
  const [offerState, setOfferState] = useState<OfferState>({ status: 'loading' });
  const [selection, setSelection] = useState<Selection>(null);
  const [mode, setMode] = useState<'live' | 'mock' | null>(null);
  const [paying, setPaying] = useState(false);
  const [showRequired, setShowRequired] = useState(false);
  const [fault, setFault] = useState<Fault | null>(null);
  const [offerNote, setOfferNote] = useState<string | null>(null);
  // Why the offer was hidden, if an XCover error hid it (shown again on the confirmation).
  const [offerFailure, setOfferFailure] = useState<string>();
  // Synchronous guard: `paying` state only disables the button after a re-render,
  // so a fast double-tap could otherwise start two payments.
  const payingRef = useRef(false);
  // One idempotency key per offer: a double-tap or retry of "Pay" can't create a second policy.
  // (A paid checkout is replaced by the confirmation, so a key is never reused for a new choice.)
  const idempotencyKey = useRef(randomUUID());

  const market = MARKETS[marketId];
  const itinerary = itineraryFor(bookingReference, tripId);
  const fareTotal = itinerary.fares[marketId];

  // A new trip, market or offer fault means a new offer: reset the choice and the idempotency key.
  function resetOffer() {
    setOfferState({ status: 'loading' });
    setSelection(null);
    setShowRequired(false);
    setOfferNote(null);
    setOfferFailure(undefined);
    idempotencyKey.current = randomUUID();
  }

  function changeTrip(next: TripId) {
    if (next === tripId) return;
    setTripId(next);
    resetOffer();
  }

  function changeMarket(next: MarketId) {
    if (next === marketId) return;
    setMarketId(next);
    resetOffer();
  }

  function choose(next: Selection) {
    setSelection(next);
    setShowRequired(false);
  }

  function changeFault(next: Fault | null) {
    if (next === fault) return;
    setFault(next);
    // Only offer faults need a fresh offer; "confirm fails" applies at payment.
    if (next?.startsWith('offer') || fault?.startsWith('offer')) resetOffer();
  }

  // Only offer faults change the offer. Depending on `fault` itself would refetch on
  // "Confirm fails" and replace the offer the traveller had already chosen from.
  const offerFault = fault === 'offer-timeout' || fault === 'offer-down' ? fault : undefined;

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const { currency } = MARKETS[marketId];
    // Wait briefly so rapid switching sends one request, not a burst (sandbox: 2 req/s).
    const timer = setTimeout(() => {
      fetchOffer({ marketId, tripId, bookingReference, simulate: offerFault }, controller.signal)
        .then((exchange) => {
          if (cancelled) return;
          checkoutStore.logExchange(exchange);
          setMode(exchange.source);
          const offer = exchange.ok ? exchange.response?.body : undefined;
          if (offer?.products?.length && offer.currency === currency) {
            setOfferState({ status: 'ready', offer });
            setOfferNote(`Offer shown · XCover answered in ${exchange.latencyMs} ms.`);
          } else {
            // Never block checkout on insurance: hide the offer and carry on.
            const reason = describeFailure(exchange, currency);
            setOfferState({ status: 'unavailable' });
            setOfferNote(`Offer hidden (${reason}). The traveller can still pay for their flights.`);
            setOfferFailure(offerFailureNote(reason, exchange));
          }
        })
        .catch(() => {
          if (cancelled) return;
          setOfferState({ status: 'unavailable' });
          setOfferNote('Offer hidden (our server did not respond). The traveller can still pay for their flights.');
          setOfferFailure(offerFailureNote('our server did not respond'));
        });
    }, OFFER_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [marketId, tripId, bookingReference, offerFault]);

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
  const total = fareTotal + (protectionLine?.amount ?? 0);

  async function pay() {
    if (payingRef.current) return;
    if (offer && selection === null) {
      setShowRequired(true);
      return;
    }
    payingRef.current = true;
    setPaying(true);
    try {
      const paymentReference = await simulateAdyenPayment();
      let protection: CheckoutResult['protection'] = { status: 'unavailable' };
      let demoNote = offer ? undefined : offerFailure;

      if (offer && selectedProduct && protectionLine) {
        // Confirm only after payment succeeds.
        const exchange = await confirmProtection({
          marketId,
          tripId,
          bookingReference,
          offerId: offer.id,
          quoteIds: [selectedProduct.id],
          idempotencyKey: idempotencyKey.current,
          paymentReference,
          totalPrice: protectionLine.amount,
          simulate: fault === 'confirm-down' ? fault : undefined,
        }).catch(() => null);
        const chosen = { productTitle: protectionLine.title, price: protectionLine.amount };
        if (exchange) checkoutStore.logExchange(exchange);
        const booking = exchange?.response?.body;
        if (exchange?.ok && booking?.id) {
          protection = { status: 'confirmed', ...chosen, booking };
        } else if (!exchange?.response) {
          // No answer (timeout or network): XCover may still have created the policy, so the
          // outcome is unknown, not failed. Reconcile later with the same idempotency key.
          protection = { status: 'pending', ...chosen };
        } else {
          protection = { status: 'failed', ...chosen, reason: exchange.error ?? 'Unknown error' };
        }
        demoNote = confirmFailureNote(exchange) ?? undefined;
      } else if (offer && selection === 'declined') {
        // Recording the decline is best-effort; it never affects the flight booking.
        const exchange = await declineProtection(offer.id).catch(() => null);
        if (exchange) checkoutStore.logExchange(exchange);
        protection = { status: 'declined' };
      }

      checkoutStore.setResult({
        marketId,
        bookingReference,
        paymentReference,
        tripId,
        fareTotal,
        protection,
        ...(demoNote ? { demoNote } : {}),
      });
      // Replace, not push: going back must not return to a checkout that has already been paid.
      router.replace('/confirmation');
    } finally {
      payingRef.current = false;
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
          <TripSwitcher value={tripId} onChange={changeTrip} disabled={paying} />
          <MarketSwitcher value={marketId} onChange={changeMarket} disabled={paying} />
          <TripSummary itinerary={itinerary} market={market} />
          <ProtectionOffer
            state={offerState}
            market={market}
            selection={selection}
            onSelect={choose}
            showRequired={showRequired}
            orderTotal={formatMoney(fareTotal, market)}
            travellerCount={itinerary.travellers.length}
          />
          <PriceSummary
            market={market}
            fareTotal={fareTotal}
            passengers={itinerary.travellers.length}
            protection={protectionLine}
          />
          <Button
            label={paying ? 'Processing payment…' : `Pay ${formatMoney(total, market)}`}
            onPress={pay}
            disabled={paying || offerState.status === 'loading'}
          />
          <Text style={styles.footnote}>
            Prototype for a Cover Genius case study. Payments are simulated (Adyen); insurance calls go to the XCover
            API{mode === 'mock' ? ' (currently mock mode: no sandbox credentials configured)' : ''}.
          </Text>
          <DemoControls value={fault} onChange={changeFault} disabled={paying} offerNote={offerNote} />
          <ApiInspector exchanges={exchanges} />
        </View>
      </ScrollView>
    </View>
  );
}

function describeFailure(exchange: ApiExchange<OfferResponse>, currency: string): string {
  if (!exchange.response) return exchange.error ?? 'no response';
  if (!exchange.ok) return `XCover returned HTTP ${exchange.response.status}`;
  const offer = exchange.response.body;
  if (offer.currency !== currency) return `offer is in ${offer.currency}, expected ${currency}`;
  return 'no products for this trip';
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: 48 },
  column: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', gap: spacing.lg },
  footnote: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
});
