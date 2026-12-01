import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { monoFont, radius, spacing } from '@/constants/theme';

/** A labelled, scrollable block of pretty-printed JSON. */
export function JsonBlock({ label, value }: { label: string; value: unknown }) {
  const text = value === undefined ? '(no body)' : value === null ? '(empty, null)' : JSON.stringify(value, null, 2);
  return (
    <View style={styles.block}>
      <Text style={styles.label}>{label}</Text>
      <ScrollView style={styles.code} nestedScrollEnabled>
        <Text selectable style={styles.codeText}>
          {text}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  label: { color: '#8FA6B6', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  code: { maxHeight: 280, backgroundColor: '#0B151C', borderRadius: radius.sm, padding: spacing.sm },
  codeText: { color: '#D6E6F0', fontFamily: monoFont, fontSize: 11, lineHeight: 16 },
});
