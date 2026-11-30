import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import type { FlightSegment, Itinerary, Market } from '@/lib/booking/itinerary';
import { formatDate, localTime } from '@/lib/format';

function Segment({ label, segment, locale }: { label: string; segment: FlightSegment; locale: string }) {
  return (
    <View style={styles.segment}>
      <Text style={styles.segmentLabel}>
        {label} · {formatDate(segment.departure, locale)} · {segment.flightNumber}
      </Text>
      <View style={styles.route}>
        <View>
          <Text style={styles.time}>{localTime(segment.departure)}</Text>
          <Text style={styles.airport}>
            {segment.from.code} · {segment.from.city}
          </Text>
        </View>
        <Text style={styles.arrow}>✈︎</Text>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.time}>{localTime(segment.arrival)}</Text>
          <Text style={styles.airport}>
            {segment.to.code} · {segment.to.city}
          </Text>
        </View>
      </View>
    </View>
  );
}

export function TripSummary({ itinerary, market }: { itinerary: Itinerary; market: Market }) {
  return (
    <Card title={`Your trip · Booking ${itinerary.bookingReference}`}>
      <Segment label="Outbound" segment={itinerary.outbound} locale={market.locale} />
      {itinerary.inbound ? (
        <Segment label="Return" segment={itinerary.inbound} locale={market.locale} />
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
  segment: { gap: spacing.xs },
  segmentLabel: { fontSize: 13, color: colors.textMuted },
  route: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  time: { fontSize: 22, fontWeight: '700', color: colors.text },
  airport: { fontSize: 13, color: colors.textMuted },
  arrow: { fontSize: 20, color: colors.brand },
  divider: { height: 1, backgroundColor: colors.border },
  label: { fontSize: 13, color: colors.textMuted },
  passenger: { fontSize: 15, color: colors.text },
});
