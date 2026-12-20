import '@/global.css';

import { Platform } from 'react-native';

import { colors, radii, spacing } from '@/constants/tokens';

const darkPalette = {
  text: colors.text,
  background: colors.background,
  backgroundElement: colors.surface,
  backgroundSelected: colors.surfaceElevated,
  textSecondary: colors.textMuted,
  border: colors.border,
  accent: colors.primary,
  accentSoft: colors.primaryLight,
  lavender: colors.primaryLight,
  secondary: colors.secondary,
  warning: colors.accent,
  success: colors.success,
  error: colors.error,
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
  half: spacing.xs / 2,
  one: spacing.xs,
  two: spacing.sm,
  three: spacing.md,
  four: spacing.lg,
  five: spacing.xl,
  six: spacing.xxl,
} as const;

export const Radii = {
  card: radii.lg,
  pill: radii.pill,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
