import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { JsonBlock } from '@/components/inspector/json-block';
import { Badge } from '@/components/ui/badge';
import { colors, monoFont, radius, spacing } from '@/constants/theme';
import type { ApiExchange } from '@/lib/xcover/types';

function statusTone(exchange: ApiExchange): { fg: string; bg: string } {
  if (!exchange.response) return { fg: colors.danger, bg: '#FDECEC' };
  if (exchange.ok) return { fg: colors.success, bg: colors.successBg };
  return { fg: colors.warning, bg: colors.warningBg };
}

function endpoint(url: string): string {
  try {
    const { pathname, search } = new URL(url);
    return pathname.replace(/^\/(xcover|x)/, '') + search;
  } catch {
    return url;
  }
}

/** One XCover call in the inspector: a summary row that expands to the full request and response. */
export function ExchangeRow({ exchange, initiallyOpen }: { exchange: ApiExchange; initiallyOpen: boolean }) {
  const [open, setOpen] = useState(initiallyOpen);
  const tone = statusTone(exchange);
  const status = exchange.response ? String(exchange.response.status) : 'ERR';

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.header}>
        <Text style={styles.chevron}>{open ? '▾' : '▸'}</Text>
        <View style={[styles.status, { backgroundColor: tone.bg }]}>
          <Text style={[styles.statusText, { color: tone.fg }]}>{status}</Text>
        </View>
        <View style={styles.title}>
          <Text style={styles.label}>{exchange.label}</Text>
          <Text style={styles.path} numberOfLines={1}>
            {exchange.request.method} {endpoint(exchange.request.url)}
          </Text>
        </View>
        <Text style={styles.latency}>{exchange.latencyMs} ms</Text>
        {exchange.simulated ? (
          // A simulated fault never reaches XCover, so it must not be labelled LIVE.
          <Badge label="SIMULATED" tone="mock" />
        ) : (
          <Badge label={exchange.source === 'live' ? 'LIVE' : 'MOCK'} tone={exchange.source === 'live' ? 'live' : 'mock'} />
        )}
      </Pressable>

      {open ? (
        <View style={styles.details}>
          <Text style={styles.meta}>
            {new Date(exchange.timestamp).toLocaleTimeString()} · {exchange.attempts} attempt
            {exchange.attempts === 1 ? '' : 's'}
            {exchange.error ? ` · ${exchange.error}` : ''}
          </Text>
          {exchange.simulated ? (
            <Text style={styles.simulated}>
              Demo fault injected ({exchange.simulated}): the request ran through the real client, but no response came
              from XCover.
            </Text>
          ) : null}
          <Text selectable style={styles.url}>
            {exchange.request.method} {exchange.request.url}
          </Text>
          <JsonBlock label="Request headers (signature redacted)" value={exchange.request.headers} />
          <JsonBlock label="Request body" value={exchange.request.body} />
          <JsonBlock
            label={exchange.response ? `Response · HTTP ${exchange.response.status}` : 'Response'}
            value={exchange.response ? exchange.response.body : `No response: ${exchange.error ?? 'unknown error'}`}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { backgroundColor: '#152733', borderRadius: radius.md, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm },
  chevron: { color: '#8FA6B6', width: 12 },
  status: { borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 2, minWidth: 40, alignItems: 'center' },
  statusText: { fontFamily: monoFont, fontSize: 12, fontWeight: '700' },
  title: { flex: 1, minWidth: 0 },
  label: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  path: { color: '#8FA6B6', fontFamily: monoFont, fontSize: 11 },
  latency: { color: '#BFE7F7', fontFamily: monoFont, fontSize: 12 },
  details: { padding: spacing.sm, paddingTop: 0, gap: spacing.sm },
  meta: { color: '#8FA6B6', fontSize: 12 },
  url: { color: '#BFE7F7', fontFamily: monoFont, fontSize: 12 },
  simulated: { color: '#FFC870', fontSize: 12 },
});
