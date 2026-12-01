import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/constants/theme';

/** One line of the price summary; `strong` is used for the total. */
export function PriceRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, strong && styles.strong]}>{label}</Text>
      <Text style={[styles.value, strong && styles.strong]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  label: { flex: 1, fontSize: 14, color: colors.textMuted },
  value: { fontSize: 14, color: colors.text },
  strong: { fontSize: 17, fontWeight: '800', color: colors.text },
});
