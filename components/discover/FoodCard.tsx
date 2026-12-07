import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, shadow, spacing } from '@/constants/theme';
import { FoodListing } from '@/types/food';

import { AvailabilityMeter } from '../skia/AvailabilityMeter';
import { CardGlow } from '../skia/CardGlow';
import { FoodPhoto } from '../skia/FoodPhoto';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { DonorAvatar, DonorTypePill } from './DonorBadge';

interface FoodCardProps {
  listing: FoodListing;
  width: number;
  isFavorite: boolean;
  isReserved: boolean;
  canReserve: boolean;
  /** The card the user last opened — keeps its glow when they come back. */
  isSelected?: boolean;
  onPress: (listing: FoodListing) => void;
  onToggleFavorite: (id: string) => void;
  onReserve: (listing: FoodListing) => void;
}

function FoodCardBase({
  listing,
  width,
  isFavorite,
  isReserved,
  canReserve,
  isSelected = false,
  onPress,
  onToggleFavorite,
  onReserve,
}: FoodCardProps) {
  const [touching, setTouching] = useState(false);
  const isBiz = listing.donor.type === 'business';
  const soldOut = listing.portionsLeft <= 0;

  let action: { label: string; variant: 'primary' | 'success' | 'ghost'; disabled: boolean };
  if (isReserved) action = { label: 'Reserved', variant: 'success', disabled: true };
  else if (soldOut) action = { label: 'Fully reserved', variant: 'ghost', disabled: true };
  else if (!canReserve) action = { label: 'Donate only', variant: 'ghost', disabled: true };
  else action = { label: 'Reserve', variant: 'primary', disabled: false };

  return (
    <Pressable
      onPress={() => onPress(listing)}
      onPressIn={() => setTouching(true)}
      onPressOut={() => setTouching(false)}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      accessibilityLabel={`${listing.title} from ${listing.donor.name}, ${listing.distanceMiles.toFixed(1)} miles away`}
      style={({ pressed }) => [
        styles.card,
        { width },
        isBiz ? styles.bizCard : styles.personalCard,
        pressed && { transform: [{ scale: 0.98 }] },
      ]}>
      <View>
        <FoodPhoto
          uri={listing.image}
          width={width}
          height={width * 0.82}
          soldOut={soldOut}
          expiresInHours={listing.expiresInHours}
        />
        <View style={styles.imageTopRow}>
          <DonorTypePill donor={listing.donor} small />
          <Pressable
            hitSlop={10}
            onPress={() => onToggleFavorite(listing.id)}
            accessibilityRole="button"
            accessibilityLabel={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            style={({ pressed }) => [styles.heart, pressed && { transform: [{ scale: 0.88 }] }]}>
            <Icon
              name={isFavorite ? 'heartFill' : 'heart'}
              size={17}
              color={isFavorite ? colors.terracotta : colors.ink}
            />
          </Pressable>
        </View>
        <View style={styles.distancePill}>
          <Icon name="nearMe" size={11} color={colors.white} />
          <Text style={styles.distanceText}>{listing.distanceMiles.toFixed(1)} mi</Text>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {listing.title}
        </Text>

        <View style={styles.donorRow}>
          <DonorAvatar donor={listing.donor} size={20} />
          <Text style={styles.donorName} numberOfLines={1}>
            {listing.donor.name}
          </Text>
          {listing.donor.verified && <Icon name="seal" size={13} color={colors.sage500} />}
        </View>

        <View style={styles.metaRow}>
          <Icon name="clock" size={12} color={colors.inkMuted} />
          <Text style={styles.meta} numberOfLines={1}>
            {listing.pickupWindow}
          </Text>
        </View>

        <AvailabilityMeter
          left={listing.portionsLeft}
          total={listing.portionsTotal}
          expiresInHours={listing.expiresInHours}
          compact
        />

        <Button
          label={action.label}
          variant={action.variant}
          size="sm"
          disabled={action.disabled}
          icon={isReserved ? 'check' : undefined}
          onPress={() => onReserve(listing)}
          style={{ marginTop: 2 }}
        />
      </View>

      {/* Whole-card highlight while touched, and on the card you last opened */}
      <CardGlow active={touching || isSelected} radius={radius.lg} />
    </Pressable>
  );
}

export const FoodCard = memo(FoodCardBase);

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadow.card,
  },
  personalCard: { backgroundColor: colors.white },
  bizCard: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.businessSoft,
  },
  imageTopRow: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heart: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  distancePill: {
    position: 'absolute',
    bottom: spacing.sm,
    left: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(31,42,34,0.72)',
  },
  distanceText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  body: { padding: spacing.md, gap: 7 },
  title: { fontSize: 16, fontWeight: '700', color: colors.ink, lineHeight: 20, minHeight: 40 },
  donorRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  donorName: { flexShrink: 1, fontSize: 13, fontWeight: '600', color: colors.inkSoft },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  meta: { flexShrink: 1, fontSize: 12, fontWeight: '500', color: colors.inkMuted },
});
