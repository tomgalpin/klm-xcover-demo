import type { ReactNode } from 'react';
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

export function Card({ title, children, style }: { title?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.card, style]}>
      {title ? <Text style={styles.cardTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function Button({
  label,
  onPress,
  disabled,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        variant === 'secondary' && styles.buttonSecondary,
        disabled && styles.buttonDisabled,
        pressed && !disabled && { opacity: 0.85 },
      ]}>
      <Text style={[styles.buttonLabel, variant === 'secondary' && styles.buttonLabelSecondary]}>{label}</Text>
    </Pressable>
  );
}

/**
 * A link to an external page (e.g. XCover's policy wording or claims form).
 * Announced as a link to screen readers; a URL that can't be opened is ignored,
 * not an unhandled error. Doesn't trigger a pressable parent (e.g. a selectable card).
 */
export function ExternalLink({
  url,
  label,
  style,
}: {
  url: string;
  label: string;
  style?: StyleProp<TextStyle>;
}) {
  function open(event?: GestureResponderEvent) {
    event?.stopPropagation?.();
    Linking.openURL(url).catch(() => {});
  }
  return (
    <Text accessibilityRole="link" accessibilityLabel={label} style={[styles.link, style]} onPress={open}>
      {label}
    </Text>
  );
}

export function Badge({ label, tone }: { label: string; tone: 'live' | 'mock' | 'neutral' }) {
  const palette = {
    live: { bg: colors.successBg, fg: colors.success },
    mock: { bg: colors.warningBg, fg: colors.warning },
    neutral: { bg: colors.background, fg: colors.textMuted },
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.badgeLabel, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  button: {
    backgroundColor: colors.brand,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
  },
  buttonSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.brand },
  buttonDisabled: { backgroundColor: colors.border, borderColor: colors.border },
  buttonLabel: { color: '#fff', fontSize: 16, fontWeight: '700' },
  buttonLabelSecondary: { color: colors.brand },
  link: { fontSize: 14, color: colors.brand, textDecorationLine: 'underline' },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  badgeLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
});
