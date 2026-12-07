import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DonorAvatar } from '@/components/discover/DonorBadge';
import { CATEGORY_COLORS } from '@/components/discover/occupancy';
import { DEFAULT_CENTER } from '@/components/nearby/mapGeometry';
import { PickupTripPlanner } from '@/components/nearby/PickupTripPlanner';
import { NearbyMap } from '@/components/skia/NearbyMap';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { colors, radius, shadow, spacing, type } from '@/constants/theme';
import { usePantry } from '@/context/PantryContext';
import { CATEGORIES, DISTANCE_OPTIONS } from '@/data/mockListings';
import { useNearbyLocation } from '@/hooks/useNearbyLocation';

export default function NearbyScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { listings, searchOrigin, isUsingDeviceLocation, setSearchOrigin, pickupTrip, toggleTripStop } = usePantry();
  const { busy, message, locate } = useNearbyLocation();

  const [radiusMi, setRadiusMi] = useState<number>(3);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [recenterKey, setRecenterKey] = useState(0);

  const inRange = useMemo(
    () => listings.filter((l) => l.distanceMiles <= radiusMi).sort((a, b) => a.distanceMiles - b.distanceMiles),
    [listings, radiusMi],
  );
  const selected = listings.find((l) => l.id === selectedId) ?? null;

  const mapW = width - spacing.lg * 2;
  const mapH = Math.min(380, mapW * 1.05);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxxl }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View style={styles.pad}>
        <Text style={type.display}>Nearby</Text>
        <Text style={[type.body, { color: colors.inkSoft, marginTop: 4 }]}>
          {inRange.length} pickup{inRange.length === 1 ? '' : 's'} within {radiusMi} mi
        </Text>
        <Text style={[type.caption, { marginTop: spacing.sm }]}>
          {isUsingDeviceLocation ? 'Near your current location' : 'Exploring Ann Arbor · Kerrytown'}
        </Text>
        <View style={styles.controls}>
          <Button label={busy ? 'Finding location…' : 'Use my location'} icon="nearMe" size="sm"
            variant="secondary" disabled={busy} onPress={() => { void locate(); }} />
          <Button label="Recenter" size="sm" variant="ghost" onPress={() => setRecenterKey((key) => key + 1)} />
          {isUsingDeviceLocation && (
            <Button label="Ann Arbor" size="sm" variant="ghost" onPress={() => {
              setSearchOrigin(DEFAULT_CENTER, false);
              setSelectedId(null);
            }} />
          )}
        </View>
        {message && <Text accessibilityLiveRegion="polite" style={styles.locationMessage}>{message}</Text>}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {DISTANCE_OPTIONS.map((d) => (
          <Chip key={d} label={`${d} mi`} icon="nearMe" selected={radiusMi === d} onPress={() => setRadiusMi(d)} />
        ))}
      </ScrollView>

      <View style={[styles.pad, styles.mapCard]}>
        <NearbyMap
          listings={listings}
          radiusMiles={radiusMi}
          selectedId={selectedId}
          onSelect={setSelectedId}
          width={mapW}
          height={mapH}
          center={searchOrigin}
          isUserLocation={isUsingDeviceLocation}
          recenterKey={recenterKey}
        />
        <View style={styles.legend}>
          {CATEGORIES.map((c) => (
            <View key={c} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: CATEGORY_COLORS[c] }]} />
              <Text style={type.caption}>{c}</Text>
            </View>
          ))}
          <View style={styles.legendItem}>
            <View style={[styles.dot, { borderRadius: 3, backgroundColor: colors.inkMuted }]} />
            <Text style={type.caption}>Business</Text>
          </View>
        </View>
        <View style={styles.privacy}>
          <Icon name="shield" size={14} color={colors.sage600} />
          <Text style={styles.privacyText}>Only approximate pickup areas are shown. The map never receives private addresses.</Text>
        </View>
        <Text style={type.caption}>Sample food listings on a real map. Distances are approximate, straight-line miles.</Text>
      </View>

      {/* Selected pickup preview */}
      {selected ? (
        <View style={[styles.pad, { marginTop: spacing.lg }]}>
          <View style={styles.preview}>
            <Image source={{ uri: selected.image }} style={styles.previewImg} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={type.heading} numberOfLines={1}>
                {selected.title}
              </Text>
              <View style={styles.inline}>
                <DonorAvatar donor={selected.donor} size={18} />
                <Text style={type.caption} numberOfLines={1}>
                  {selected.donor.name}
                </Text>
              </View>
              <Text style={[type.caption, { color: colors.sage700 }]}>
                ≈ {selected.distanceMiles.toFixed(1)} mi · {selected.pickupArea}
              </Text>
            </View>
            <Pressable onPress={() => setSelectedId(null)} hitSlop={10} accessibilityLabel="Close preview">
              <Icon name="close" size={14} color={colors.inkMuted} />
            </Pressable>
          </View>
          <Button
            label="View details"
            icon="chevronRight"
            style={{ marginTop: spacing.sm }}
            onPress={() => router.push({ pathname: '/listing/[id]', params: { id: selected.id } })}
          />
          <Button label={pickupTrip.stopIds.includes(selected.id) ? 'Remove from trip' : 'Add to trip'}
            icon={pickupTrip.stopIds.includes(selected.id) ? 'check' : 'plus'} variant="secondary"
            style={{ marginTop: spacing.sm }} onPress={() => toggleTripStop(selected.id)} />
        </View>
      ) : (
        <Text style={[type.caption, styles.hint]}>Tap a marker or a pickup below to preview it. Tap again to cycle through nearby markers.</Text>
      )}

      <View style={[styles.pad, { marginTop: spacing.xl }]}>
        <PickupTripPlanner locationBusy={busy} onLocate={() => locate()} />
      </View>

      {/* In-range list */}
      <View style={[styles.pad, { marginTop: spacing.xl, gap: spacing.sm }]}>
        <Text style={type.heading}>In range</Text>
        {inRange.length === 0 ? (
          <Text style={[type.body, { color: colors.inkSoft }]}>Nothing this close. Try a bigger radius.</Text>
        ) : (
          inRange.map((l) => (
            <View
              key={l.id}
              style={[styles.row, l.id === selectedId && { borderColor: colors.sage600 }]}>
              <Pressable accessibilityRole="button" accessibilityState={{ selected: l.id === selectedId }}
                accessibilityLabel={`${l.title}, approximately ${l.distanceMiles.toFixed(1)} miles away`}
                onPress={() => setSelectedId(l.id)} style={styles.rowMain}>
                <View style={[styles.dot, { backgroundColor: CATEGORY_COLORS[l.category] }]} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={type.bodyStrong} numberOfLines={1}>{l.title}</Text>
                  <Text style={type.caption}>≈ {l.distanceMiles.toFixed(1)} mi</Text>
                </View>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityState={{ selected: pickupTrip.stopIds.includes(l.id) }}
                accessibilityLabel={`${pickupTrip.stopIds.includes(l.id) ? 'Remove' : 'Add'} ${l.title} ${pickupTrip.stopIds.includes(l.id) ? 'from' : 'to'} trip`}
                onPress={() => toggleTripStop(l.id)} style={[styles.tripButton, pickupTrip.stopIds.includes(l.id) && styles.tripButtonOn]}>
                <Icon name={pickupTrip.stopIds.includes(l.id) ? 'check' : 'plus'} size={20} color={colors.sage700} />
              </Pressable>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  pad: { paddingHorizontal: spacing.lg },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  locationMessage: { ...type.caption, color: colors.sage700, marginTop: spacing.sm },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
  mapCard: { gap: spacing.sm },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  privacy: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.sage50,
  },
  privacyText: { flex: 1, fontSize: 13, lineHeight: 18, color: colors.sage700 },
  hint: { textAlign: 'center', marginTop: spacing.lg },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    ...shadow.card,
  },
  previewImg: { width: 64, height: 64, borderRadius: radius.md, backgroundColor: colors.creamDeep },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
  tripButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  tripButtonOn: { backgroundColor: colors.sage100 },
});
