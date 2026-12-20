export const colors = {
  background: '#080F1A',
  surface: '#111827',
  surfaceElevated: '#1E293B',
  primary: '#7C3AED',
  primaryLight: '#A78BFA',
  secondary: '#14B8A6',
  accent: '#F59E0B',
  success: '#22C55E',
  error: '#EF4444',
  warning: '#FBBF24',
  text: '#F8FAFC',
  textMuted: '#A1A1AA',
  border: '#334155',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 40, lineHeight: 48, fontWeight: '700' as const },
  title: { fontSize: 32, lineHeight: 40, fontWeight: '700' as const },
  subtitle: { fontSize: 22, lineHeight: 30, fontWeight: '600' as const },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: '600' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const },
} as const;

export const fontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export const iconSizes = {
  sm: 16,
  md: 24,
  lg: 32,
  xl: 48,
} as const;

export const illustrationSizes = {
  empty: { width: 240, height: 210 },
  dimension: { width: 280, height: 202 },
  banner: { width: 320, height: 93 },
  wallpaper: { width: 180, height: 320 },
  badge: { width: 96, height: 96 },
  ring: { width: 96, height: 96 },
  reference: { width: 320, height: 180 },
} as const;

export const shadows = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
} as const;
