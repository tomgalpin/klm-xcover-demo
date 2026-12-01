import { StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';

/** A radio circle, filled when selected (the row around it handles the press). */
export function Radio({ selected }: { selected: boolean }) {
  return <View style={[styles.radio, selected && styles.selected]}>{selected && <View style={styles.dot} />}</View>;
}

const styles = StyleSheet.create({
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { borderColor: colors.brand },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand },
});
