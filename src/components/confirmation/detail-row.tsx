import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/constants/theme';

/** A label on the left and a bold value on the right, e.g. "Policy reference  XXXXX-XXXXX-INS". */
export function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  label: { fontSize: 14, color: colors.textMuted },
  value: { fontSize: 14, fontWeight: '700', color: colors.text },
});
