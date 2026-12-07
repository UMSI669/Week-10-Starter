/** Google Maps geography with PantryShare's original Skia radar and privacy zones. */
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { MapSurface } from '@/components/nearby/MapSurface';
import { MapOverlay } from '@/components/nearby/MapOverlay';
import { hitTest, isCoordinate, projectCoordinate, type MapBounds } from '@/components/nearby/mapGeometry';
import type { MapStatus } from '@/components/nearby/mapTypes';
import { Button } from '@/components/ui/Button';
import { colors, type } from '@/constants/theme';
import type { Coordinate, FoodListing } from '@/types/food';

interface NearbyMapProps {
  listings: FoodListing[];
  radiusMiles: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  width: number;
  height: number;
  center: Coordinate;
  isUserLocation: boolean;
  recenterKey: number;
}

export function NearbyMap({ listings, radiusMiles, selectedId, onSelect, width, height, center, isUserLocation, recenterKey }: NearbyMapProps) {
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [status, setStatus] = useState<MapStatus>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const markers = useMemo(() => bounds ? listings.filter((l) => isCoordinate(l.publicCoordinate)).map((listing) => ({
    listing,
    id: listing.id,
    point: projectCoordinate(listing.publicCoordinate, bounds, width, height),
  })) : [], [listings, bounds, width, height]);

  const selectAt = useCallback((coordinate: Coordinate) => {
    if (!bounds) return;
    const hits = hitTest(markers, projectCoordinate(coordinate, bounds, width, height));
    // Repeated taps cycle through pickups sharing one approximate area.
    const current = hits.findIndex((hit) => hit.id === selectedId);
    onSelect(hits.length ? hits[(current + 1) % hits.length].id : null);
  }, [bounds, markers, width, height, selectedId, onSelect]);

  return (
    <View style={[styles.container, { width, height }]}>
      <MapSurface key={attempt} center={center} radiusMiles={radiusMiles} width={width} height={height}
        recenterKey={recenterKey} onBoundsChange={setBounds} onMapPress={selectAt} onStatusChange={setStatus} />
      {status.state === 'ready' && bounds && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <MapOverlay markers={markers} center={center} bounds={bounds} radiusMiles={radiusMiles}
            selectedId={selectedId} isUserLocation={isUserLocation} width={width} height={height} />
        </View>
      )}
      {status.state !== 'ready' && (
        <View style={styles.status} accessibilityLiveRegion="polite">
          {status.state === 'loading' ? (
            <><ActivityIndicator color={colors.sage600} /><Text style={styles.message}>Loading Google Maps…</Text></>
          ) : (
            <>
              <Text style={type.heading}>Map unavailable</Text>
              <Text style={styles.message}>{status.message}</Text>
              <Button label="Retry map" size="sm" variant="secondary" onPress={() => {
                setBounds(null);
                setStatus({ state: 'loading' });
                setAttempt((value) => value + 1);
              }} />
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#E8EFE3' },
  status: { position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#E8EFE3' },
  message: { ...type.body, color: colors.inkSoft, textAlign: 'center' },
});
