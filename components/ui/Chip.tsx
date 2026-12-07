import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

import { Icon, IconName } from './Icon';

interface ChipProps {
  label: string;
  selected?: boolean;
  icon?: IconName;
  count?: number;
  onPress?: () => void;
}

export function Chip({ label, selected = false, icon, count, onPress }: ChipProps) {
  const fg = selected ? colors.white : colors.sage700;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        selected ? styles.selected : styles.unselected,
        pressed && { transform: [{ scale: 0.96 }] },
      ]}>
      {icon && <Icon name={icon} size={16} color={fg} />}
      <Text style={[styles.label, { color: fg }]}>{label}</Text>
      {count !== undefined && (
        <Text style={[styles.count, selected ? styles.countSelected : styles.countUnselected]}>
          {count}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  selected: { backgroundColor: colors.sage700, borderColor: colors.sage700 },
  unselected: { backgroundColor: colors.white, borderColor: colors.sage100 },
  label: { fontSize: 15, fontWeight: '600' },
  count: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  countSelected: { backgroundColor: 'rgba(255,255,255,0.22)', color: colors.white },
  countUnselected: { backgroundColor: colors.sage50, color: colors.sage700 },
});
