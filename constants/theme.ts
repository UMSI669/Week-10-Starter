/**
 * PantryShare design system.
 * Sage green + cream palette, generous radii, large readable type.
 */
import { Platform, TextStyle, ViewStyle } from 'react-native';

export const colors = {
  // Brand
  sage900: '#24352B',
  sage700: '#3F5E49',
  sage600: '#4E7359',
  sage500: '#6B8F71',
  sage300: '#A9C2A5',
  sage100: '#E3ECDF',
  sage50: '#F1F6EE',

  // Neutrals
  cream: '#FAF6EE',
  creamDeep: '#F2EBDD',
  white: '#FFFFFF',
  ink: '#1F2A22',
  inkSoft: '#56645A',
  inkMuted: '#8A968D',
  border: '#E6E0D2',

  // Accents
  honey: '#E3A649',
  honeySoft: '#FBEFD9',
  terracotta: '#D2694B',
  terracottaSoft: '#F9E3DB',
  sky: '#5B8DB8',

  // Business donor accent
  business: '#2F4A3A',
  businessSoft: '#E5EDE7',

  overlay: 'rgba(20, 30, 24, 0.45)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const type = {
  display: { fontSize: 30, fontWeight: '800', letterSpacing: -0.6, color: colors.ink },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.3, color: colors.ink },
  heading: { fontSize: 18, fontWeight: '700', color: colors.ink },
  body: { fontSize: 16, fontWeight: '400', color: colors.ink, lineHeight: 22 },
  bodyStrong: { fontSize: 16, fontWeight: '600', color: colors.ink },
  label: { fontSize: 14, fontWeight: '600', color: colors.inkSoft },
  caption: { fontSize: 13, fontWeight: '500', color: colors.inkMuted },
} satisfies Record<string, TextStyle>;

export const shadow = {
  card: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#2B3A2F',
      shadowOpacity: 0.08,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
    },
    default: { elevation: 3 },
  }),
  floating: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#2B3A2F',
      shadowOpacity: 0.16,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 10 },
    },
    default: { elevation: 8 },
  }),
};
