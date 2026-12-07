import { StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '@/constants/theme';
import { Donor } from '@/types/food';

import { Icon } from '../ui/Icon';

/** Pill shown over food images — dark sage for businesses, cream for neighbors. */
export function DonorTypePill({ donor, small }: { donor: Donor; small?: boolean }) {
  const isBiz = donor.type === 'business';
  return (
    <View style={[styles.pill, isBiz ? styles.bizPill : styles.personalPill, small && styles.small]}>
      <Icon name={isBiz ? 'store' : 'home'} size={small ? 11 : 13} color={isBiz ? colors.white : colors.sage700} />
      <Text style={[styles.pillText, { color: isBiz ? colors.white : colors.sage700 }, small && { fontSize: 11 }]}>
        {isBiz ? donor.businessKind ?? 'Business' : 'Neighbor'}
      </Text>
    </View>
  );
}

export function DonorAvatar({ donor, size = 26 }: { donor: Donor; size?: number }) {
  const isBiz = donor.type === 'business';
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: isBiz ? size * 0.3 : size / 2,
        backgroundColor: isBiz ? colors.business : colors.honeySoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ fontSize: size * 0.38, fontWeight: '800', color: isBiz ? colors.white : '#8A5A12' }}>
        {donor.initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  small: { paddingHorizontal: 7, paddingVertical: 4 },
  bizPill: { backgroundColor: colors.business },
  personalPill: { backgroundColor: 'rgba(255,255,255,0.94)' },
  pillText: { fontSize: 12, fontWeight: '700' },
});
