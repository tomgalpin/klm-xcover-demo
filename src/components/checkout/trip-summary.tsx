import { StyleSheet, Text, View } from 'react-native';

import { SegmentRow } from '@/components/checkout/segment-row';
import { Card } from '@/components/ui/card';
import { colors } from '@/constants/theme';
import type { Itinerary, Market } from '@/lib/booking/itinerary';

export function TripSummary({ itinerary, market }: { itinerary: Itinerary; market: Market }) {
  return (
    <Card title={`Your trip · Booking ${itinerary.bookingReference}`}>
      <SegmentRow label="Outbound" segment={itinerary.outbound} locale={market.locale} />
      {itinerary.inbound ? (
        <SegmentRow label="Return" segment={itinerary.inbound} locale={market.locale} />
      ) : (
        <Text style={styles.label}>One-way</Text>
      )}
      <View style={styles.divider} />
      <Text style={styles.label}>Passengers ({itinerary.travellers.length}) · {itinerary.cabin}</Text>
      {itinerary.travellers.map((t, index) => (
        // Index in the key: two passengers can share a name.
        <Text key={`${index}-${t.firstName}`} style={styles.passenger}>
          {t.firstName} {t.lastName}
          {t.type === 'adult' ? '' : ` · ${t.type}`}
        </Text>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  divider: { height: 1, backgroundColor: colors.border },
  label: { fontSize: 13, color: colors.textMuted },
  passenger: { fontSize: 15, color: colors.text },
});
