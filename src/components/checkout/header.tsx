import { StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { colors, maxContentWidth, spacing } from '@/constants/theme';

export function CheckoutHeader({ mode }: { mode: 'live' | 'mock' | null }) {
  return (
    <View style={styles.bar}>
      <View style={styles.inner}>
        <View>
          <Text style={styles.logo}>KLM</Text>
          <Text style={styles.sub}>Booking · Extras & payment</Text>
        </View>
        {mode ? (
          <Badge label={mode === 'live' ? 'XCOVER SANDBOX · LIVE' : 'MOCK DATA'} tone={mode === 'live' ? 'live' : 'mock'} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.brandDark, paddingVertical: spacing.lg, paddingHorizontal: spacing.lg },
  inner: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: { color: '#fff', fontSize: 26, fontWeight: '800', fontStyle: 'italic', letterSpacing: 1 },
  sub: { color: '#BFE7F7', fontSize: 13, marginTop: 2 },
});
