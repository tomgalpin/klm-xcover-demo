// Presenter-only controls (not part of KLM's checkout): inject an XCover fault to show
// that insurance can never block the ticket sale.

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import type { Fault } from '@/lib/xcover/simulate';

const OPTIONS: { value: Fault | null; label: string; help: string }[] = [
  { value: null, label: 'Normal', help: 'All calls go to XCover as usual.' },
  {
    value: 'offer-timeout',
    label: 'Offer times out',
    help: 'Create offer never answers. The 1.5s timeout fires and the offer is hidden.',
  },
  { value: 'offer-down', label: 'Offer API down', help: 'Create offer returns 503. The offer is hidden.' },
  {
    value: 'confirm-down',
    label: 'Confirm fails',
    help: 'Confirm returns 503: retried with back-off, then the flights are still booked.',
  },
];

export function DemoControls({
  value,
  onChange,
  disabled,
  offerNote,
}: {
  value: Fault | null;
  onChange: (fault: Fault | null) => void;
  disabled?: boolean;
  /** What happened to the offer, for the presenter (the traveller sees nothing). */
  offerNote: string | null;
}) {
  const active = OPTIONS.find((o) => o.value === value) ?? OPTIONS[0];
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Demo controls · simulate XCover faults</Text>
      <View style={styles.options}>
        {OPTIONS.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.label}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(option.value)}
              style={[styles.option, selected && styles.optionSelected, disabled && styles.disabled]}>
              <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.help}>{active.help}</Text>
      {offerNote ? <Text style={styles.note}>{offerNote}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.warning,
    backgroundColor: colors.warningBg,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  title: { fontSize: 13, fontWeight: '800', color: colors.warning, letterSpacing: 0.3 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
  },
  optionSelected: { borderColor: colors.warning },
  optionText: { fontSize: 13, color: colors.text },
  optionTextSelected: { fontWeight: '700', color: colors.warning },
  disabled: { opacity: 0.5 },
  help: { fontSize: 12, color: colors.textMuted },
  note: { fontSize: 12, color: colors.text, fontWeight: '600' },
});
