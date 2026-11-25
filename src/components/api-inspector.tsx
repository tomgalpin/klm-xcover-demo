// Shows every XCover call made during this session so stakeholders can validate the
// live integration: endpoint, status, latency, redacted headers, request and response.

import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import type { ApiExchange } from '@/lib/xcover/types';

const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'ui-monospace, Menlo, monospace' });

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

function JsonBlock({ label, value }: { label: string; value: unknown }) {
  const text = value === undefined ? '(no body)' : value === null ? '(empty, null)' : JSON.stringify(value, null, 2);
  return (
    <View style={styles.block}>
      <Text style={styles.blockLabel}>{label}</Text>
      <ScrollView style={styles.code} nestedScrollEnabled>
        <Text selectable style={styles.codeText}>
          {text}
        </Text>
      </ScrollView>
    </View>
  );
}

function ExchangeRow({ exchange, initiallyOpen }: { exchange: ApiExchange; initiallyOpen: boolean }) {
  const [open, setOpen] = useState(initiallyOpen);
  const tone = statusTone(exchange);
  const status = exchange.response ? String(exchange.response.status) : 'ERR';

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.rowHeader}>
        <Text style={styles.chevron}>{open ? '▾' : '▸'}</Text>
        <View style={[styles.status, { backgroundColor: tone.bg }]}>
          <Text style={[styles.statusText, { color: tone.fg }]}>{status}</Text>
        </View>
        <View style={styles.rowTitle}>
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

export function ApiInspector({ exchanges }: { exchanges: ApiExchange[] }) {
  const [open, setOpen] = useState(true);
  const live = exchanges.some((e) => e.source === 'live');

  return (
    <View style={styles.panel}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.panelHeader}>
        <Text style={styles.panelTitle}>
          {open ? '▾' : '▸'} API inspector · XCover calls ({exchanges.length})
        </Text>
        <Text style={styles.panelSub}>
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
  panel: {
    backgroundColor: '#0E1B24',
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  panelHeader: { gap: 2 },
  panelTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  panelSub: { color: '#8FA6B6', fontSize: 12 },
  row: { backgroundColor: '#152733', borderRadius: radius.md, overflow: 'hidden' },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm },
  chevron: { color: '#8FA6B6', width: 12 },
  status: { borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 2, minWidth: 40, alignItems: 'center' },
  statusText: { fontFamily: mono, fontSize: 12, fontWeight: '700' },
  rowTitle: { flex: 1, minWidth: 0 },
  label: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  path: { color: '#8FA6B6', fontFamily: mono, fontSize: 11 },
  latency: { color: '#BFE7F7', fontFamily: mono, fontSize: 12 },
  details: { padding: spacing.sm, paddingTop: 0, gap: spacing.sm },
  meta: { color: '#8FA6B6', fontSize: 12 },
  url: { color: '#BFE7F7', fontFamily: mono, fontSize: 12 },
  simulated: { color: '#FFC870', fontSize: 12 },
  block: { gap: 4 },
  blockLabel: { color: '#8FA6B6', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  code: { maxHeight: 280, backgroundColor: '#0B151C', borderRadius: radius.sm, padding: spacing.sm },
  codeText: { color: '#D6E6F0', fontFamily: mono, fontSize: 11, lineHeight: 16 },
});
