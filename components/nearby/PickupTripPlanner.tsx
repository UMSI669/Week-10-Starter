import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { colors, radius, spacing, type } from '@/constants/theme';
import { usePantry } from '@/context/PantryContext';
import type { Coordinate } from '@/types/food';
import type { TripTravelMode } from '@/types/trip';
import { openTripNavigation } from './openTripNavigation';
import { buildPickupTrip, coordinateQuery, homeCoordinate, homeQueryError, suggestStopOrder } from './tripPlanning';

const MODES: { value: TripTravelMode; label: string }[] = [
  { value: 'driving', label: 'Drive' },
  { value: 'walking', label: 'Walk' },
  { value: 'bicycling', label: 'Bike' },
];

interface Props {
  locationBusy: boolean;
  onLocate: () => Promise<Coordinate | undefined>;
}

export function PickupTripPlanner({ locationBusy, onLocate }: Props) {
  const { pickupTrip, listings, reservations, setTripHome, setTripTravelMode, setTripStops, toggleTripStop, clearTrip } = usePantry();
  const [expanded, setExpanded] = useState(true);
  const [opening, setOpening] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const stops = useMemo(() => pickupTrip.stopIds.flatMap((id) => {
    const listing = listings.find((item) => item.id === id);
    return listing ? [listing] : [];
  }), [pickupTrip.stopIds, listings]);
  const reservedIds = useMemo(() => [...new Set(reservations
    .filter((reservation) => reservation.status === 'pending' || reservation.status === 'confirmed')
    .map((reservation) => reservation.listingId))], [reservations]);
  const plan = useMemo(() => {
    if (!stops.length || homeQueryError(pickupTrip.homeQuery)) return { sections: [], error: null };
    try {
      return { sections: buildPickupTrip(pickupTrip.homeQuery, stops, pickupTrip.travelMode), error: null };
    } catch (error) {
      return { sections: [], error: error instanceof Error ? error.message : 'Could not plan this trip.' };
    }
  }, [pickupTrip.homeQuery, pickupTrip.travelMode, stops]);
  const coordinate = homeCoordinate(pickupTrip.homeQuery);
  const homeError = pickupTrip.homeQuery.trim() ? homeQueryError(pickupTrip.homeQuery) : null;

  const moveStop = (index: number, direction: number) => {
    const ids = [...pickupTrip.stopIds];
    const other = index + direction;
    if (other < 0 || other >= ids.length) return;
    [ids[index], ids[other]] = [ids[other], ids[index]];
    setTripStops(ids);
    setFeedback(null);
  };

  const setCurrentLocationAsHome = async () => {
    setFeedback(null);
    const location = await onLocate();
    if (location) setTripHome(coordinateQuery(location));
    else setFeedback('Home location was not set. You can enter your address instead.');
  };

  const openNavigation = async (url: string) => {
    setOpening(true);
    setFeedback(null);
    try {
      await openTripNavigation(url);
    } catch {
      setFeedback('Could not open Google Maps. Check your connection and try again.');
    } finally {
      setOpening(false);
    }
  };

  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
        accessibilityLabel={`${expanded ? 'Collapse' : 'Expand'} pickup trip planner`}
        onPress={() => setExpanded((value) => !value)} style={styles.header}>
        <Icon name="map" size={22} color={colors.sage700} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={type.heading}>Pickup trip</Text>
          <Text style={type.caption}>Home → {stops.length} pickup{stops.length === 1 ? '' : 's'} → Home</Text>
        </View>
        <Text style={styles.headerAction}>{expanded ? 'Hide' : 'Plan'}</Text>
      </Pressable>

      {expanded && (
        <View style={styles.body}>
          <Text style={type.bodyStrong}>Home · start & finish</Text>
          <TextInput accessibilityLabel="Home address or coordinates" value={pickupTrip.homeQuery}
            onChangeText={(value) => { setTripHome(value); setFeedback(null); }}
            placeholder="Street address, city, or latitude,longitude" placeholderTextColor={colors.inkMuted}
            maxLength={200} autoCorrect={false} autoCapitalize="words" style={styles.input} />
          <Button label={locationBusy ? 'Finding location…' : 'Use my location as home'} size="sm" variant="secondary"
            icon="home" disabled={locationBusy} onPress={() => { void setCurrentLocationAsHome(); }} />
          <Text style={type.caption}>Home stays in this session. Opening navigation shares home and your stops with Google Maps.</Text>
          {homeError && <Text style={styles.feedback} accessibilityLiveRegion="polite">{homeError}</Text>}

          <View style={styles.wrap}>
            {MODES.map((mode) => <Chip key={mode.value} label={mode.label}
              selected={pickupTrip.travelMode === mode.value} onPress={() => { setTripTravelMode(mode.value); setFeedback(null); }} />)}
          </View>

          <View style={styles.stopHeading}>
            <Text style={type.bodyStrong}>Visit order</Text>
            {stops.length > 0 && <Pressable accessibilityRole="button" onPress={() => { setTripStops([]); setFeedback(null); }}
              style={styles.textAction}><Text style={styles.headerAction}>Clear stops</Text></Pressable>}
          </View>
          <View style={styles.homeRow}>
            <Icon name="home" size={17} color={colors.sage700} /><Text style={styles.homeLabel}>Start at home</Text>
          </View>
          {!stops.length && <Text style={type.caption}>Use “Add to trip” on a pickup below or in its map preview.</Text>}
          {stops.map((stop, index) => (
            <View key={stop.id} style={styles.stopRow}>
              <View style={styles.number}><Text style={styles.numberText}>{index + 1}</Text></View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={type.bodyStrong} numberOfLines={2}>{stop.title}</Text>
                <Text style={type.caption}>{stop.pickupArea}</Text>
              </View>
              <View style={styles.stopActions}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Move ${stop.title} earlier`}
                  accessibilityState={{ disabled: index === 0 }} disabled={index === 0}
                  onPress={() => moveStop(index, -1)} style={[styles.orderButton, index === 0 && styles.disabled]}>
                  <Text style={styles.arrow}>↑</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Move ${stop.title} later`}
                  accessibilityState={{ disabled: index === stops.length - 1 }} disabled={index === stops.length - 1}
                  onPress={() => moveStop(index, 1)} style={[styles.orderButton, index === stops.length - 1 && styles.disabled]}>
                  <Text style={styles.arrow}>↓</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${stop.title} from trip`}
                  onPress={() => { toggleTripStop(stop.id); setFeedback(null); }} style={styles.orderButton}>
                  <Icon name="close" size={14} color={colors.sage700} />
                </Pressable>
              </View>
            </View>
          ))}
          <View style={styles.homeRow}>
            <Icon name="home" size={17} color={colors.sage700} /><Text style={styles.homeLabel}>Return home</Text>
          </View>

          {reservedIds.length > 0 && <Button label="Add my upcoming pickups" size="sm" variant="secondary"
            onPress={() => { setTripStops([...pickupTrip.stopIds, ...reservedIds]); setFeedback(null); }} />}
          {coordinate && stops.length > 1 && <Button label="Suggest stop order" size="sm" variant="secondary"
            onPress={() => {
              setTripStops(suggestStopOrder(coordinate, stops));
              setFeedback('Order suggested using straight-line distances. Check pickup times before leaving.');
            }} />}
          <Text style={type.caption}>Google Maps calculates roads and travel times in this visit order. These sample pickups use approximate area locations, not exact pickup addresses.</Text>

          {plan.sections.length > 1 && <Text style={styles.feedback}>This trip opens in {plan.sections.length} sections. Complete them in order; the final section returns home.</Text>}
          {plan.sections.length <= 1 ? (
            <Button label="Navigate round trip" icon="nearMe" disabled={opening || plan.sections.length === 0}
              onPress={() => { if (plan.sections[0]) void openNavigation(plan.sections[0].url); }} />
          ) : plan.sections.map((section, index) => (
            <Button key={index} label={`Open section ${index + 1}: ${section.startLabel} → ${section.endLabel}`}
              icon="nearMe" size="sm" disabled={opening} onPress={() => { void openNavigation(section.url); }} />
          ))}
          <Text style={type.caption}>Opens Google Maps or its website. Away from the starting point, Google Maps may show a route preview first.</Text>
          {(feedback || plan.error) && <Text style={styles.feedback} accessibilityLiveRegion="polite">{plan.error ?? feedback}</Text>}
          {(stops.length > 0 || pickupTrip.homeQuery.length > 0) && <Button label="Clear home & trip" size="sm" variant="ghost"
            onPress={() => { clearTrip(); setFeedback(null); }} />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.sage100, borderRadius: radius.lg, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, gap: spacing.md },
  headerAction: { ...type.label, color: colors.sage700 },
  body: { padding: spacing.lg, paddingTop: 0, gap: spacing.md },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.sm, padding: spacing.md, ...type.body, minHeight: 48 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stopHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  textAction: { paddingVertical: spacing.md, paddingLeft: spacing.md },
  homeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  homeLabel: { ...type.label, color: colors.sage700 },
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm, borderTopWidth: 1, borderColor: colors.sage100 },
  number: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sage700 },
  numberText: { color: colors.white, fontWeight: '800', fontSize: 13 },
  stopActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', width: 88 },
  orderButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  arrow: { fontSize: 23, color: colors.sage700 },
  disabled: { opacity: 0.25 },
  feedback: { ...type.caption, color: colors.sage700, lineHeight: 19 },
});
