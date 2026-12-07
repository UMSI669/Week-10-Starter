import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DonorAvatar, DonorTypePill } from '@/components/discover/DonorBadge';
import { EmptyState } from '@/components/discover/EmptyState';
import { ReserveSheet } from '@/components/discover/ReserveSheet';
import { AvailabilityMeter, availabilityTone } from '@/components/skia/AvailabilityMeter';
import { FoodPhoto } from '@/components/skia/FoodPhoto';
import { ProgressRing } from '@/components/skia/ProgressRing';
import { Button } from '@/components/ui/Button';
import { Icon, IconName } from '@/components/ui/Icon';
import { colors, radius, shadow, spacing, type } from '@/constants/theme';
import { usePantry } from '@/context/PantryContext';

const HERO_HEIGHT = 340;

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { getListing, isFavorite, toggleFavorite, getReservationFor, accountType } = usePantry();
  const [reserveOpen, setReserveOpen] = useState(false);

  const listing = getListing(id);

  if (!listing) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 60 }]}>
        <EmptyState
          icon="box"
          title="Listing not found"
          message="This food may have already been picked up or removed by the donor."
          actionLabel="Back to Discover"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const fav = isFavorite(listing.id);
  const reservation = getReservationFor(listing.id);
  const isBiz = listing.donor.type === 'business';
  const soldOut = listing.portionsLeft <= 0;
  const tone = availabilityTone(listing.portionsLeft, listing.expiresInHours);

  let cta = { label: 'Reserve pickup', disabled: false, icon: 'calendar' as IconName };
  if (reservation) cta = { label: `Reserved · ${reservation.pickupSlot}`, disabled: true, icon: 'check' };
  else if (accountType === 'business') cta = { label: 'Business accounts donate only', disabled: true, icon: 'store' };
  else if (soldOut) cta = { label: 'Fully reserved', disabled: true, icon: 'clock' };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View>
          <FoodPhoto
            uri={listing.image.replace('w=600&h=600', 'w=1000&h=800')}
            width={width}
            height={HERO_HEIGHT}
            soldOut={soldOut}
            expiresInHours={listing.expiresInHours}
          />
          <View style={[styles.heroBar, { top: insets.top + spacing.sm }]}>
            <RoundButton icon="back" label="Back" onPress={() => router.back()} />
            <RoundButton
              icon={fav ? 'heartFill' : 'heart'}
              color={fav ? colors.terracotta : colors.ink}
              label={fav ? 'Remove from favorites' : 'Add to favorites'}
              onPress={() => toggleFavorite(listing.id)}
            />
          </View>
        </View>

        <View style={styles.sheet}>
          <View style={styles.pillRow}>
            <DonorTypePill donor={listing.donor} />
            <View style={styles.categoryPill}>
              <Text style={styles.categoryText}>{listing.category}</Text>
            </View>
            <Text style={styles.posted}>{listing.postedAgo}</Text>
          </View>

          <Text style={[type.display, { fontSize: 28 }]}>{listing.title}</Text>
          <Text style={[type.body, { color: colors.inkSoft, marginTop: spacing.sm }]}>{listing.description}</Text>

          {/* Availability */}
          <View style={[styles.card, styles.availability]}>
            <ProgressRing
              progress={listing.portionsTotal ? listing.portionsLeft / listing.portionsTotal : 0}
              size={84}
              strokeWidth={9}
              gradient={tone.gradient}
              trackColor={tone.soft}>
              <Text style={[styles.ringValue, { color: tone.color }]}>{listing.portionsLeft}</Text>
              <Text style={styles.ringLabel}>of {listing.portionsTotal}</Text>
            </ProgressRing>
            <View style={{ flex: 1, gap: 4 }}>
              <AvailabilityMeter
                left={listing.portionsLeft}
                total={listing.portionsTotal}
                expiresInHours={listing.expiresInHours}
              />
              <Text style={type.caption}>
                {listing.expiresInHours <= 24
                  ? `Listing ends in about ${listing.expiresInHours} hr${listing.expiresInHours === 1 ? '' : 's'}`
                  : `Available for ${Math.round(listing.expiresInHours / 24)}+ days`}
              </Text>
            </View>
          </View>

          {/* Quick facts */}
          <View style={styles.facts}>
            <Fact icon="box" label="Quantity" value={listing.quantityLabel} />
            <Fact icon="tag" label="Date" value={listing.dateLabel} />
            <Fact icon="thermometer" label="Storage" value={listing.storage} />
            <Fact icon="clock" label="Pickup" value={listing.pickupWindow} />
          </View>

          {/* Allergens */}
          <Text style={styles.sectionTitle}>Allergens</Text>
          <View style={styles.tagWrap}>
            {listing.allergens.length === 0 ? (
              <View style={[styles.tag, { backgroundColor: colors.sage50 }]}>
                <Icon name="check" size={14} color={colors.sage600} />
                <Text style={[styles.tagText, { color: colors.sage700 }]}>No common allergens listed</Text>
              </View>
            ) : (
              listing.allergens.map((a) => (
                <View key={a} style={[styles.tag, { backgroundColor: colors.terracottaSoft }]}>
                  <Icon name="warning" size={13} color={colors.terracotta} />
                  <Text style={[styles.tagText, { color: '#9A4128' }]}>{a}</Text>
                </View>
              ))
            )}
          </View>

          {listing.tags.length > 0 && (
            <View style={[styles.tagWrap, { marginTop: spacing.sm }]}>
              {listing.tags.map((t) => (
                <View key={t} style={[styles.tag, { backgroundColor: colors.honeySoft }]}>
                  <Text style={[styles.tagText, { color: '#8A5A12' }]}>{t}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Pickup area */}
          <Text style={styles.sectionTitle}>Pickup area</Text>
          <View style={styles.areaCard}>
            <View style={styles.areaMap}>
              {/* Map-style placeholder: approximate radius, never the exact address */}
              <View style={[styles.mapRing, { width: 120, height: 120 }]} />
              <View style={[styles.mapRing, { width: 70, height: 70, backgroundColor: 'rgba(107,143,113,0.22)' }]} />
              <View style={styles.mapDot}>
                <Icon name="location" size={14} color={colors.white} />
              </View>
              <View style={[styles.road, { top: 30, transform: [{ rotate: '-8deg' }] }]} />
              <View style={[styles.road, { top: 88, transform: [{ rotate: '6deg' }] }]} />
            </View>
            <View style={{ padding: spacing.lg, gap: 6 }}>
              <Text style={type.heading}>{listing.pickupArea}</Text>
              <Text style={type.caption}>About {listing.distanceMiles.toFixed(1)} mi away</Text>
              <View style={styles.privacyRow}>
                <Icon name="shield" size={14} color={colors.sage600} />
                <Text style={styles.privacyText}>Exact address shared after the donor confirms</Text>
              </View>
            </View>
          </View>

          {/* Donor */}
          <Text style={styles.sectionTitle}>{isBiz ? 'Donated by' : 'Shared by'}</Text>
          <View style={[styles.donorCard, isBiz && { backgroundColor: colors.businessSoft }]}>
            <DonorAvatar donor={listing.donor} size={48} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={type.heading}>{listing.donor.name}</Text>
                {listing.donor.verified && <Icon name="seal" size={16} color={colors.sage500} />}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <Icon name="star" size={13} color={colors.honey} />
                <Text style={type.caption}>
                  {listing.donor.rating.toFixed(1)} ·{' '}
                  {isBiz ? `Verified ${listing.donor.businessKind?.toLowerCase()}` : 'Neighbor'}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Sticky CTA */}
      <View style={[styles.ctaBar, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <Button
          label={cta.label}
          icon={cta.icon}
          size="lg"
          variant={reservation ? 'success' : 'primary'}
          disabled={cta.disabled}
          onPress={() => setReserveOpen(true)}
        />
      </View>

      <ReserveSheet listing={reserveOpen ? listing : null} onClose={() => setReserveOpen(false)} />
    </View>
  );
}

function RoundButton({
  icon,
  label,
  color = colors.ink,
  onPress,
}: {
  icon: IconName;
  label: string;
  color?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.round, pressed && { transform: [{ scale: 0.92 }] }]}>
      <Icon name={icon} size={18} color={color} />
    </Pressable>
  );
}

function Fact({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={18} color={colors.sage600} />
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  heroBar: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  sheet: {
    marginTop: -28,
    backgroundColor: colors.cream,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
  },
  pillRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  categoryPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.sage100,
  },
  categoryText: { fontSize: 12, fontWeight: '700', color: colors.sage700 },
  posted: { marginLeft: 'auto', fontSize: 13, color: colors.inkMuted, fontWeight: '500' },
  card: {
    marginTop: spacing.xl,
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    ...shadow.card,
  },
  availability: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  ringValue: { fontSize: 24, fontWeight: '800', lineHeight: 26 },
  ringLabel: { fontSize: 11, fontWeight: '600', color: colors.inkMuted },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.lg },
  fact: {
    width: '47.5%',
    flexGrow: 1,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  factLabel: { fontSize: 12, fontWeight: '600', color: colors.inkMuted, marginTop: 4 },
  factValue: { fontSize: 15, fontWeight: '700', color: colors.ink },
  sectionTitle: { ...type.heading, marginTop: spacing.xxl, marginBottom: spacing.md },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  tagText: { fontSize: 14, fontWeight: '600' },
  areaCard: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden', ...shadow.card },
  areaMap: {
    height: 150,
    backgroundColor: '#E8EFE3',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  road: { position: 'absolute', left: -20, right: -20, height: 10, backgroundColor: 'rgba(255,255,255,0.85)' },
  mapRing: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(107,143,113,0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(107,143,113,0.35)',
    zIndex: 1,
  },
  mapDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.sage600,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.white,
    zIndex: 2,
  },
  privacyRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  privacyText: { fontSize: 13, color: colors.sage700, fontWeight: '600' },
  donorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
  },
  ctaBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    backgroundColor: colors.cream,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
