import { StyleSheet, View } from 'react-native';

import { PriceRow } from '@/components/checkout/price-row';
import { Card } from '@/components/ui/card';
import { colors } from '@/constants/theme';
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
      <PriceRow
        label={`Flights (${passengers} passenger${passengers === 1 ? '' : 's'}, incl. taxes)`}
        value={formatMoney(fareTotal, market)}
      />
      {protection ? <PriceRow label={protection.title} value={formatMoney(protection.amount, market)} /> : null}
      <View style={styles.divider} />
      <PriceRow label="Total" value={formatMoney(total, market)} strong />
    </Card>
  );
}

const styles = StyleSheet.create({
  divider: { height: 1, backgroundColor: colors.border },
});
