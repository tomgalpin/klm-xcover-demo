import { Linking, StyleSheet, Text, type GestureResponderEvent, type StyleProp, type TextStyle } from 'react-native';

import { colors } from '@/constants/theme';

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

const styles = StyleSheet.create({
  link: { fontSize: 14, color: colors.brand, textDecorationLine: 'underline' },
});
