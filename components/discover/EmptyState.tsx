import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, type } from '@/constants/theme';

import { Button } from '../ui/Button';
import { Icon, IconName } from '../ui/Icon';

interface EmptyStateProps {
  icon?: IconName;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon = 'leaf', title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.iconCircle}>
        <Icon name={icon} size={34} color={colors.sage500} />
      </View>
      <Text style={[type.title, styles.center]}>{title}</Text>
      <Text style={[type.body, styles.center, { color: colors.inkSoft }]}>{message}</Text>
      {actionLabel && onAction && (
        <Button label={actionLabel} variant="secondary" icon="refresh" onPress={onAction} style={{ marginTop: spacing.sm }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingHorizontal: spacing.xxl, paddingVertical: spacing.xxxl, gap: spacing.md },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.sage50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
});
