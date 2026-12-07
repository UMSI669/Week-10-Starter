import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';

import { colors, radius } from '@/constants/theme';

import { Icon, IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'ghost' | 'success';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const VARIANTS: Record<Variant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.sage700, fg: colors.white, border: colors.sage700 },
  secondary: { bg: colors.sage50, fg: colors.sage700, border: colors.sage100 },
  ghost: { bg: 'transparent', fg: colors.sage700, border: colors.border },
  success: { bg: colors.honeySoft, fg: '#8A5A12', border: colors.honeySoft },
};

const SIZES: Record<Size, { h: number; font: number; px: number; icon: number }> = {
  sm: { h: 36, font: 14, px: 12, icon: 14 },
  md: { h: 48, font: 16, px: 18, icon: 18 },
  lg: { h: 58, font: 18, px: 22, icon: 20 },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled,
  style,
}: ButtonProps) {
  const v = VARIANTS[variant];
  const s = SIZES[size];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        {
          height: s.h,
          paddingHorizontal: s.px,
          backgroundColor: v.bg,
          borderColor: v.border,
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}>
      {icon && <Icon name={icon} size={s.icon} color={v.fg} />}
      <Text style={{ color: v.fg, fontSize: s.font, fontWeight: '700' }} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
});
