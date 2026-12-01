import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { MARKETS, type MarketId } from '@/lib/booking/itinerary';

// Stands in for KLM.com's country/language selector, so the demo can show one
// integration serving multiple markets with local currency.
export function MarketSwitcher({
  value,
  onChange,
  disabled,
}: {
  value: MarketId;
  onChange: (id: MarketId) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>Booking from</Text>
      <Text style={styles.hint}>One XCover integration, every market: currency and language follow the country.</Text>
      <View style={styles.tiles}>
        {Object.values(MARKETS).map((market) => {
          const selected = market.id === value;
          return (
            <Pressable
              key={market.id}
              accessibilityRole="button"
              accessibilityLabel={`${market.label} · ${market.currency}`}
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(market.id)}
              style={[styles.tile, selected && styles.tileSelected, disabled && { opacity: 0.5 }]}>
              <Text style={[styles.code, selected && styles.textSelected]}>
                {selected ? '✓ ' : ''}
                {market.id}
              </Text>
              <Text style={[styles.country, selected && styles.textSelected]}>{market.label}</Text>
              <Text style={[styles.currency, selected && styles.currencySelected]}>{market.currency}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.xs },
  label: { fontSize: 15, fontWeight: '700', color: colors.text },
  hint: { fontSize: 12, color: colors.textMuted, marginBottom: spacing.xs },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    backgroundColor: colors.surface,
  },
  // Navy, not sky blue: white text on sky blue is too low-contrast to read.
  tileSelected: { borderColor: colors.brand, backgroundColor: colors.brandDark },
  code: { fontSize: 22, fontWeight: '800', color: colors.brandDark },
  country: { fontSize: 13, color: colors.text, textAlign: 'center' },
  currency: {
    marginTop: spacing.xs,
    fontSize: 12,
    fontWeight: '700',
    color: colors.brandDark,
    backgroundColor: colors.selectedBg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  textSelected: { color: colors.surface },
  currencySelected: { backgroundColor: colors.surface, color: colors.brandDark },
});
