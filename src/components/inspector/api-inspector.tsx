// Shows every XCover call made during this session so stakeholders can validate the
// live integration: endpoint, status, latency, redacted headers, request and response.

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ExchangeRow } from '@/components/inspector/exchange-row';
import { radius, spacing } from '@/constants/theme';
import type { ApiExchange } from '@/lib/xcover/types';

/** The dark panel listing every XCover call, newest first (the newest expanded). */
export function ApiInspector({ exchanges }: { exchanges: ApiExchange[] }) {
  const [open, setOpen] = useState(true);
  const live = exchanges.some((e) => e.source === 'live');

  return (
    <View style={styles.panel}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.header}>
        <Text style={styles.title}>
          {open ? '▾' : '▸'} API inspector · XCover calls ({exchanges.length})
        </Text>
        <Text style={styles.subtitle}>
          {live ? 'Server-side calls to the XCover sandbox' : 'Calls appear here as you use the checkout'}
        </Text>
      </Pressable>
      {open
        ? exchanges.map((exchange, index) => (
            <ExchangeRow
              key={`${exchange.timestamp}-${exchange.label}-${index}`}
              exchange={exchange}
              initiallyOpen={index === 0}
            />
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: '#0E1B24', borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  header: { gap: 2 },
  title: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  subtitle: { color: '#8FA6B6', fontSize: 12 },
});
