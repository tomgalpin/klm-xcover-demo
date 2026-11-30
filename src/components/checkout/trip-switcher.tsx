import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { TRIPS, TRIP_IDS, type TripId } from '@/lib/booking/itinerary';

/**
 * Picks one of the sample bookings (standing in for the PSS), so the demo can show
 * XCover pricing and eligibility reacting to different trips.
 */
export function TripSwitcher({
  value,
  onChange,
  disabled,
}: {
  value: TripId;
  onChange: (id: TripId) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>Sample booking</Text>
      <View style={styles.options}>
        {TRIP_IDS.map((id) => {
          const selected = id === value;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(id)}
              style={[styles.option, selected && styles.optionSelected, disabled && { opacity: 0.5 }]}>
              <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{TRIPS[id].label}</Text>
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
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  optionSelected: { borderColor: colors.brand, backgroundColor: colors.selectedBg },
  optionText: { fontSize: 13, color: colors.text },
  optionTextSelected: { fontWeight: '700', color: colors.brandDark },
});
