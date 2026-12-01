import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/constants/theme';
import type { FlightSegment } from '@/lib/booking/itinerary';
import { formatDate, localTime } from '@/lib/format';

/** One flight: date and flight number, then departure and arrival in airport-local time. */
export function SegmentRow({ label, segment, locale }: { label: string; segment: FlightSegment; locale: string }) {
  return (
    <View style={styles.segment}>
      <Text style={styles.label}>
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
        <View style={styles.arrival}>
          <Text style={styles.time}>{localTime(segment.arrival)}</Text>
          <Text style={styles.airport}>
            {segment.to.code} · {segment.to.city}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  segment: { gap: spacing.xs },
  label: { fontSize: 13, color: colors.textMuted },
  route: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  time: { fontSize: 22, fontWeight: '700', color: colors.text },
  airport: { fontSize: 13, color: colors.textMuted },
  arrow: { fontSize: 20, color: colors.brand },
  arrival: { alignItems: 'flex-end' },
});
