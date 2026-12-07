import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, type } from '@/constants/theme';
import { usePantry } from '@/context/PantryContext';
import { PICKUP_SLOTS } from '@/data/mockListings';
import { FoodListing, Reservation } from '@/types/food';

import { ConfettiBurst } from '../skia/ConfettiBurst';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Chip';
import { Icon } from '../ui/Icon';

interface ReserveSheetProps {
  listing: FoodListing | null;
  onClose: () => void;
}

/** Two-step flow: pick a pickup slot → confirmation/success state. */
export function ReserveSheet({ listing, onClose }: ReserveSheetProps) {
  const { reserveListing } = usePantry();
  const [slot, setSlot] = useState(PICKUP_SLOTS[1]);
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);
  const listingId = listing?.id;

  useEffect(() => {
    if (listingId) {
      setSlot(PICKUP_SLOTS[1]);
      setConfirmed(null);
    }
  }, [listingId]);

  if (!listing) return null;

  const confirm = () => {
    const r = reserveListing(listing.id, slot);
    if (r) setConfirmed(r);
  };

  return (
    <BottomSheet visible={!!listing} onClose={onClose} title={confirmed ? undefined : 'Reserve pickup'}>
      {confirmed ? (
        <View style={styles.success}>
          <ConfettiBurst trigger={confirmed.createdAt} originY={0.12} />
          <View style={styles.successIcon}>
            <Icon name="check" size={44} color={colors.sage600} />
          </View>
          <Text style={[type.title, { textAlign: 'center' }]}>You’re all set!</Text>
          <Text style={[type.body, styles.successBody]}>
            <Text style={{ fontWeight: '700' }}>{listing.title}</Text> is held for you.{'\n'}
            Pickup at <Text style={{ fontWeight: '700' }}>{confirmed.pickupSlot}</Text> · {listing.pickupArea}
          </Text>

          <View style={styles.pending}>
            <Icon name="clock" size={16} color="#8A5A12" />
            <Text style={styles.pendingText}>
              Waiting for {listing.donor.name} to confirm. The exact address will be shared once confirmed.
            </Text>
          </View>

          <Button
            label="View My Pickups"
            size="lg"
            icon="calendar"
            onPress={() => {
              onClose();
              router.push('/pickups');
            }}
            style={{ alignSelf: 'stretch' }}
          />
          <Button label="Keep browsing" variant="ghost" onPress={onClose} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : (
        <View>
          <View style={styles.summary}>
            <Image source={{ uri: listing.image }} style={styles.thumb} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={type.heading} numberOfLines={2}>
                {listing.title}
              </Text>
              <Text style={type.caption}>
                {listing.quantityLabel} · {listing.donor.name}
              </Text>
              <Text style={[type.caption, { color: colors.sage600 }]}>{listing.pickupWindow}</Text>
            </View>
          </View>

          <Text style={[type.label, { marginBottom: spacing.sm }]}>Choose a pickup time</Text>
          <View style={styles.slots}>
            {PICKUP_SLOTS.map((s) => (
              <Chip key={s} label={s} selected={slot === s} onPress={() => setSlot(s)} />
            ))}
          </View>

          <View style={styles.privacy}>
            <Icon name="shield" size={18} color={colors.sage600} />
            <Text style={styles.privacyText}>
              For everyone’s privacy, you’ll see the approximate area ({listing.pickupArea}) until the donor
              confirms your pickup.
            </Text>
          </View>

          <Button label={`Confirm for ${slot}`} size="lg" icon="check" onPress={confirm} />
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: radius.lg,
    marginBottom: spacing.xl,
  },
  thumb: { width: 76, height: 76, borderRadius: radius.md, backgroundColor: colors.creamDeep },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl },
  privacy: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.sage50,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.xl,
  },
  privacyText: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.sage700 },
  success: { alignItems: 'center', gap: spacing.md, paddingTop: spacing.sm },
  successIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.sage100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  successBody: { textAlign: 'center', color: colors.inkSoft, lineHeight: 24 },
  pending: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.honeySoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  pendingText: { flex: 1, fontSize: 14, lineHeight: 20, color: '#8A5A12' },
});
