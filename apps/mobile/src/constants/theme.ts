import '@/global.css';

import { lifeOsColors, lifeOsRadii } from '@lifeos/shared-utils';
import { Platform } from 'react-native';

const darkPalette = {
  text: lifeOsColors.text,
  background: lifeOsColors.background,
  backgroundElement: lifeOsColors.surface,
  backgroundSelected: lifeOsColors.surfaceSelected,
  textSecondary: lifeOsColors.textSecondary,
  border: lifeOsColors.border,
  accent: lifeOsColors.accent,
  accentSoft: lifeOsColors.accentSoft,
  lavender: lifeOsColors.lavender,
} as const;

export const Colors = {
  light: darkPalette,
  dark: darkPalette,
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radii = lifeOsRadii;
export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
