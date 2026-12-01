// Visual tokens for the mock KLM checkout.
import { Platform } from 'react-native';

export const colors = {
  brand: '#00A1DE', // KLM-style sky blue
  brandDark: '#003145',
  background: '#F2F5F7',
  surface: '#FFFFFF',
  border: '#D9E1E7',
  text: '#0B2A3B',
  textMuted: '#5B7083',
  success: '#1E8E3E',
  successBg: '#E8F5EC',
  warning: '#B26A00',
  warningBg: '#FFF4E0',
  danger: '#C62828',
  selectedBg: '#E6F6FC',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 6, md: 10, lg: 14 };
export const maxContentWidth = 760;

/** Monospace font for code (the API inspector). */
export const monoFont = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'ui-monospace, Menlo, monospace' });
