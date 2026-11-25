import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { MARKETS, type MarketId } from '@/lib/booking/itinerary';

// Stands in for KLM.com's country/language selector, so the demo can show one
// integration serving multiple EMEA markets with local currency.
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
      <View style={styles.segmented}>
        {Object.values(MARKETS).map((market) => {
          const selected = market.id === value;
          return (
            <Pressable
              key={market.id}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(market.id)}
              style={[styles.option, selected && styles.optionSelected, disabled && { opacity: 0.5 }]}>
              <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                {market.flag} {market.label} · {market.currency}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm },
  label: { fontSize: 13, color: colors.textMuted },
  segmented: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  optionSelected: { borderColor: colors.brand, backgroundColor: colors.selectedBg },
  optionText: { fontSize: 14, color: colors.text },
  optionTextSelected: { fontWeight: '700', color: colors.brandDark },
});
