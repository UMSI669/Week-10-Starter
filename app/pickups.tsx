import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/discover/EmptyState';
import { PickupCountdown } from '@/components/skia/PickupCountdown';
import { Icon } from '@/components/ui/Icon';
import { colors, radius, shadow, spacing, type } from '@/constants/theme';
import { usePantry } from '@/context/PantryContext';

/** Minutes from `now` until a slot like "5:30 PM" today (0 if it has passed). */
function minutesUntil(slot: string, now: Date) {
  const m = slot.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return 0;
  let hours = Number(m[1]) % 12;
  if (m[3].toUpperCase() === 'PM') hours += 12;
  const target = new Date(now);
  target.setHours(hours, Number(m[2]), 0, 0);
  return Math.max(0, Math.round((target.getTime() - now.getTime()) / 60000));
}

export default function PickupsScreen() {
  const insets = useSafeAreaInsets();
  const { reservations, getListing } = usePantry();
  const [now, setNow] = useState(() => new Date());

  // Tick every 30 s so the countdown dials stay current.
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.cream }}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xxxl, gap: spacing.sm }}>
      {reservations.length === 0 ? (
        <EmptyState
          icon="calendar"
          title="No pickups yet"
          message="Reserve food on Discover and your pickups — with a live countdown — show up here."
          actionLabel="Browse food"
          onAction={() => router.back()}
        />
      ) : (
        <>
          <Text style={[type.label, { marginBottom: spacing.xs }]}>
            {reservations.length} reservation{reservations.length === 1 ? '' : 's'}
          </Text>
          {reservations.map((r) => {
            const l = getListing(r.listingId);
            if (!l) return null;
            return (
              <Pressable
                key={r.id}
                onPress={() => router.push({ pathname: '/listing/[id]', params: { id: l.id } })}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}>
                <Image source={{ uri: l.image }} style={styles.thumb} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={type.bodyStrong} numberOfLines={1}>
                    {l.title}
                  </Text>
                  <Text style={type.caption}>
                    {r.pickupSlot} · {l.pickupArea}
                  </Text>
                  <Text style={styles.status}>{r.status}</Text>
                </View>
                <PickupCountdown minutesLeft={minutesUntil(r.pickupSlot, now)} windowMinutes={180} size={60} />
              </Pressable>
            );
          })}
          <View style={styles.privacy}>
            <Icon name="shield" size={14} color={colors.sage600} />
            <Text style={styles.privacyText}>The exact address appears here once the donor confirms.</Text>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: radius.lg,
    ...shadow.card,
  },
  thumb: { width: 60, height: 60, borderRadius: radius.md, backgroundColor: colors.creamDeep },
  privacy: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.sage50,
  },
  privacyText: { flex: 1, fontSize: 13, lineHeight: 18, color: colors.sage700 },
  status: {
    alignSelf: 'flex-start',
    fontSize: 12,
    fontWeight: '800',
    color: '#8A5A12',
    backgroundColor: colors.honeySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
    textTransform: 'capitalize',
  },
});
