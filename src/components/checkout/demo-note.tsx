import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

/** Presenter-only card explaining how the app handled an XCover error (not KLM's UI). */
export function DemoNote({ note }: { note: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Demo note · how the app handled an XCover error</Text>
      <Text style={styles.body}>{note}</Text>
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
  body: { fontSize: 13, color: colors.text },
});
