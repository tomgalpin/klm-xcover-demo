import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import type { Market } from '@/lib/booking/itinerary';
import { contentList, stripHtml } from '@/lib/format';
import { contentFor, productPrice } from '@/lib/xcover/offer';
import type { OfferResponse } from '@/lib/xcover/types';

export type OfferState =
  | { status: 'loading' }
  | { status: 'ready'; offer: OfferResponse }
  | { status: 'unavailable' };

/** `null` = no choice yet, `'declined'` = opted out, otherwise the selected quote id. */
export type Selection = string | 'declined' | null;

export { contentFor };

function Radio({ selected }: { selected: boolean }) {
  return <View style={[styles.radio, selected && styles.radioSelected]}>{selected && <View style={styles.radioDot} />}</View>;
}

export function ProtectionOffer({
  state,
  market,
  selection,
  onSelect,
  showRequired,
  orderTotal,
  travellerCount,
}: {
  state: OfferState;
  market: Market;
  selection: Selection;
  onSelect: (selection: Selection) => void;
  showRequired: boolean;
  /** Formatted flight total, substituted into XCover's {order_total} decline warning. */
  orderTotal: string;
  travellerCount: number;
}) {
  if (state.status === 'unavailable') return null; // never block checkout on insurance

  if (state.status === 'loading') {
    return (
      <Card title="Protect your trip">
        <View style={styles.loading}>
          <ActivityIndicator color={colors.brand} />
          <Text style={styles.muted}>Finding cover for your trip…</Text>
        </View>
      </Card>
    );
  }

  const { offer } = state;
  const content = offer.content;

  return (
    <Card title={content?.title ?? 'Protect your trip'}>
      {content?.heading ? <Text style={styles.heading}>{content.heading}</Text> : null}
      {content?.credibility_message ? <Text style={styles.credibility}>★ {content.credibility_message}</Text> : null}

      {offer.products.map((product, index) => {
        const productContent = contentFor(offer, product, index);
        const selected = selection === product.id;
        const benefits = contentList(productContent?.benefits);
        const exclusions = contentList(productContent?.exclusions);
        return (
          <Pressable
            key={product.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onSelect(product.id)}
            style={[styles.option, selected && styles.optionSelected]}>
            <View style={styles.optionHeader}>
              <Radio selected={selected} />
              <Text style={styles.optionTitle}>{productContent?.title ?? `Option ${index + 1}`}</Text>
              <View style={styles.priceBox}>
                <Text style={styles.price}>{productPrice(product, market)}</Text>
                {/* The amount is the total for everyone (XCover's content says "per traveller"). */}
                <Text style={styles.priceUnit}>total · {travellerCount} travellers</Text>
              </View>
            </View>
            {productContent?.description ? (
              <Text style={styles.muted}>{stripHtml(productContent.description)}</Text>
            ) : null}
            {benefits.map((benefit, i) => (
              <Text key={`${i}-${benefit}`} style={styles.benefit}>
                ✓ {benefit}
              </Text>
            ))}
            {exclusions.length > 0 ? (
              <Text style={styles.exclusions}>Not covered: {exclusions.join(' · ')}</Text>
            ) : null}
            {product.details.pds_url ? (
              <Text
                style={styles.link}
                onPress={(event) => {
                  event.stopPropagation(); // don't also select the product (web click bubbling)
                  Linking.openURL(product.details.pds_url!);
                }}>
                Policy wording (PDS)
              </Text>
            ) : null}
          </Pressable>
        );
      })}

      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: selection === 'declined' }}
        onPress={() => onSelect('declined')}
        style={[styles.option, selection === 'declined' && styles.optionSelected]}>
        <View style={styles.optionHeader}>
          <Radio selected={selection === 'declined'} />
          <Text style={styles.optionTitle}>{content?.negative_cta ?? 'No thanks'}</Text>
        </View>
      </Pressable>

      {selection === 'declined' && content?.negative_cta_warning ? (
        <Text style={styles.warning}>{stripHtml(content.negative_cta_warning).replace('{order_total}', orderTotal)}</Text>
      ) : null}
      {showRequired && selection === null ? (
        <Text style={styles.required}>
          {content?.required_message ?? 'Please choose whether to add protection before paying.'}
        </Text>
      ) : null}
      {content?.disclaimer ? <Text style={styles.disclaimer}>{stripHtml(content.disclaimer)}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  loading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  heading: { fontSize: 15, fontWeight: '600', color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted },
  option: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  optionSelected: { borderColor: colors.brand, backgroundColor: colors.selectedBg },
  optionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  optionTitle: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  priceBox: { alignItems: 'flex-end' },
  price: { fontSize: 15, fontWeight: '700', color: colors.brandDark },
  priceUnit: { fontSize: 11, color: colors.textMuted },
  benefit: { fontSize: 14, color: colors.text, paddingLeft: 28 },
  exclusions: { fontSize: 12, color: colors.textMuted, paddingLeft: 28 },
  link: { fontSize: 13, color: colors.brand, textDecorationLine: 'underline', paddingLeft: 28 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: colors.brand },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand },
  required: { fontSize: 13, color: colors.danger, fontWeight: '600' },
  warning: { fontSize: 13, color: colors.warning, fontWeight: '600' },
  credibility: { fontSize: 13, color: colors.success, fontWeight: '600' },
  disclaimer: { fontSize: 11, color: colors.textMuted },
});
