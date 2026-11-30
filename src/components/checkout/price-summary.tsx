import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import type { Market } from '@/lib/booking/itinerary';
import { formatMoney } from '@/lib/format';

export function PriceSummary({
  market,
  fareTotal,
  passengers,
  protection,
}: {
  market: Market;
  fareTotal: number;
  passengers: number;
  protection: { title: string; amount: number } | null;
}) {
  const total = fareTotal + (protection?.amount ?? 0);
  return (
    <Card title="Price summary">
      <Row
        label={`Flights (${passengers} passenger${passengers === 1 ? '' : 's'}, incl. taxes)`}
        value={formatMoney(fareTotal, market)}
      />
      {protection ? <Row label={protection.title} value={formatMoney(protection.amount, market)} /> : null}
      <View style={styles.divider} />
      <Row label="Total" value={formatMoney(total, market)} strong />
    </Card>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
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
  divider: { height: 1, backgroundColor: colors.border },
});
