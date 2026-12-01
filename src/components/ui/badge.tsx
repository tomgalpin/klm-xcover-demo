import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';

const PALETTES = {
  live: { bg: colors.successBg, fg: colors.success },
  mock: { bg: colors.warningBg, fg: colors.warning },
  neutral: { bg: colors.background, fg: colors.textMuted },
};

/** A small pill label, e.g. LIVE, MOCK or SIMULATED. */
export function Badge({ label, tone }: { label: string; tone: 'live' | 'mock' | 'neutral' }) {
  const palette = PALETTES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.label, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
});
