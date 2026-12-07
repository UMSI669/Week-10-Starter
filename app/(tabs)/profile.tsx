import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BadgeMedal } from '@/components/skia/BadgeMedal';
import { DecorativeBackdrop } from '@/components/skia/DecorativeBackdrop';
import { ImpactChart } from '@/components/skia/ImpactChart';
import { ProgressRing } from '@/components/skia/ProgressRing';
import { Icon, IconName } from '@/components/ui/Icon';
import { colors, radius, shadow, spacing, type } from '@/constants/theme';
import { usePantry } from '@/context/PantryContext';
import { CURRENT_USER } from '@/data/mockListings';
import { AccountType } from '@/types/food';

const NEXT_TIER = { name: 'Gold Neighbor', points: 300 };
const WEEK = { values: [3, 5, 4, 8, 6, 9, 7], labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { listings, reservations, accountType, setAccountType, resetDemo } = usePantry();

  const active = reservations.filter((r) => r.status !== 'canceled').length;
  const shared = listings.filter((l) => l.donor.id === CURRENT_USER.id).length;
  // Mock points: a base balance plus points for what you do in the app.
  const points = 180 + active * 15 + shared * 25;
  const toNext = Math.max(0, NEXT_TIER.points - points);

  const badges = [
    { id: 'early', emoji: '🌅', label: 'Early Bird', earned: true, tint: [colors.honeySoft, colors.honey] as [string, string] },
    { id: 'rescue', emoji: '🥖', label: 'First Rescue', earned: active > 0, tint: [colors.sage100, colors.sage500] as [string, string] },
    { id: 'giver', emoji: '🤝', label: 'Generous Neighbor', earned: shared > 0, tint: [colors.terracottaSoft, colors.terracotta] as [string, string] },
    { id: 'streak', emoji: '🔥', label: '3 Rescues', earned: active >= 3, tint: [colors.honeySoft, colors.terracotta] as [string, string] },
    { id: 'hero', emoji: '🏆', label: 'Community Hero', earned: points >= NEXT_TIER.points, tint: ['#FFF4C9', '#D9A520'] as [string, string] },
  ];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: insets.top + spacing.lg, paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.lg }}
      showsVerticalScrollIndicator={false}>
      <DecorativeBackdrop height={insets.top + 220} />

      {/* Identity */}
      <View style={styles.identity}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{CURRENT_USER.initials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={type.title}>Your profile</Text>
          <Text style={type.caption}>Ann Arbor · {accountType === 'personal' ? 'Personal account' : 'Business account'}</Text>
        </View>
      </View>

      {/* PantryPoints */}
      <View style={[styles.card, styles.pointsCard]}>
        <ProgressRing
          progress={points / NEXT_TIER.points}
          size={112}
          strokeWidth={12}
          gradient={[colors.honey, colors.terracotta]}
          trackColor={colors.honeySoft}>
          <Text style={styles.points}>{points}</Text>
          <Text style={type.caption}>points</Text>
        </ProgressRing>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={type.heading}>PantryPoints</Text>
          <Text style={[type.body, { color: colors.inkSoft }]}>
            {toNext > 0 ? `${toNext} more to reach ${NEXT_TIER.name}.` : `You’re a ${NEXT_TIER.name}!`}
          </Text>
          <Text style={type.caption}>+15 per pickup · +25 per listing you share</Text>
          <View style={styles.cooldown}>
            <Icon name="clock" size={12} color="#8A5A12" />
            <Text style={styles.cooldownText}>Next reward unlocks in 3 days</Text>
          </View>
        </View>
      </View>

      {/* Badges */}
      <View style={styles.card}>
        <Text style={type.heading}>Badges</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.badges}>
          {badges.map((b, i) => (
            <View key={b.id} style={styles.badge}>
              <BadgeMedal emoji={b.emoji} earned={b.earned} tint={b.tint} delay={i * 450} />
              <Text style={[styles.badgeLabel, !b.earned && { color: colors.inkMuted }]} numberOfLines={2}>
                {b.label}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* Impact */}
      <View style={styles.card}>
        <Text style={type.heading}>Community impact</Text>
        <ImpactChart values={WEEK.values} labels={WEEK.labels} />
      </View>

      {/* Account type */}
      <View style={styles.card}>
        <Text style={type.heading}>Account type</Text>
        <View style={styles.segment}>
          {(
            [
              ['personal', 'Personal', 'home'],
              ['business', 'Business', 'store'],
            ] as [AccountType, string, IconName][]
          ).map(([k, label, icon]) => (
            <Pressable
              key={k}
              onPress={() => setAccountType(k)}
              accessibilityRole="button"
              accessibilityState={{ selected: accountType === k }}
              style={[styles.segmentItem, accountType === k && styles.segmentActive]}>
              <Icon name={icon} size={16} color={accountType === k ? colors.white : colors.inkSoft} />
              <Text style={[styles.segmentText, accountType === k && { color: colors.white }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={type.caption}>
          {accountType === 'personal'
            ? 'Personal accounts can share and reserve food.'
            : 'Business accounts can only donate — reserving is turned off.'}
        </Text>
      </View>

      {/* Links */}
      <View style={[styles.card, { paddingVertical: spacing.xs, gap: 0 }]}>
        <LinkRow icon="calendar" label="My Pickups" onPress={() => router.push('/pickups')} />
        <LinkRow
          icon="refresh"
          label="Reset Demo"
          danger
          onPress={() =>
            Alert.alert('Reset demo?', 'Restores all listings, favorites, and reservations.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Reset', style: 'destructive', onPress: resetDemo },
            ])
          }
        />
      </View>
    </ScrollView>
  );
}

function LinkRow({
  icon,
  label,
  danger,
  onPress,
}: {
  icon: IconName;
  label: string;
  danger?: boolean;
  onPress: () => void;
}) {
  const color = danger ? colors.terracotta : colors.sage700;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <View style={[styles.rowIcon, { backgroundColor: danger ? colors.terracottaSoft : colors.sage50 }]}>
        <Icon name={icon} size={18} color={color} />
      </View>
      <Text style={[type.bodyStrong, { flex: 1, color: danger ? colors.terracotta : colors.ink }]}>{label}</Text>
      <Icon name="chevronRight" size={14} color={colors.inkMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.sage600,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.white,
  },
  avatarText: { fontSize: 20, fontWeight: '800', color: colors.white },
  card: {
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    ...shadow.card,
  },
  pointsCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  points: { fontSize: 28, fontWeight: '800', color: colors.ink, lineHeight: 30 },
  cooldown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.honeySoft,
  },
  cooldownText: { fontSize: 12, fontWeight: '700', color: '#8A5A12' },
  badges: { gap: spacing.lg, paddingRight: spacing.sm },
  badge: { width: 72, alignItems: 'center', gap: 6 },
  badgeLabel: { fontSize: 12, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  segment: { flexDirection: 'row', backgroundColor: colors.creamDeep, borderRadius: radius.pill, padding: 4 },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  segmentActive: { backgroundColor: colors.sage700 },
  segmentText: { fontSize: 15, fontWeight: '700', color: colors.inkSoft },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  rowIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
