import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import MapView, { PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import { useReducedMotion } from 'react-native-reanimated';

import { regionBounds, regionForRadius } from './mapGeometry';
import { GOOGLE_MAP_STYLE } from './mapStyle';
import type { MapSurfaceProps } from './mapTypes';

/** Native implementation. Metro selects MapSurface.web.tsx for browsers. */
export function MapSurface({
  center, radiusMiles, width, height, recenterKey, onBoundsChange, onMapPress, onStatusChange,
}: MapSurfaceProps) {
  const map = useRef<MapView>(null);
  const reducedMotion = useReducedMotion();
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);
  const [initialRegion] = useState(() => regionForRadius(center, radiusMiles, width, height));
  const mapsConfig = Constants.expoConfig?.extra?.googleMaps;
  const configured = Platform.OS === 'ios' ? mapsConfig?.iosConfigured : mapsConfig?.androidConfigured;
  const needsDevelopmentBuild = Platform.OS === 'ios' && isRunningInExpoGo();

  useEffect(() => {
    if (needsDevelopmentBuild || !configured) {
      onStatusChange({ state: 'error', message: needsDevelopmentBuild
        ? 'Google Maps is available in the PantryShare development build. You can still browse pickups below.'
        : 'Google Maps is not configured for this build. You can still browse nearby pickups below.' });
      return;
    }
    onStatusChange({ state: 'loading' });
    const timeout = setTimeout(() => {
      if (!loaded.current) onStatusChange({ state: 'error', message: 'The map could not load. Check your connection and try again.' });
    }, 20000);
    return () => clearTimeout(timeout);
  }, [configured, needsDevelopmentBuild, onStatusChange]);

  useEffect(() => {
    if (!ready) return;
    map.current?.animateToRegion(regionForRadius(center, radiusMiles, width, height), reducedMotion ? 0 : 550);
  }, [center, radiusMiles, width, height, recenterKey, ready, reducedMotion]);

  const updateBounds = useCallback((region: Region) => {
    if (region.latitudeDelta > 0 && region.longitudeDelta !== 0) onBoundsChange(regionBounds(region));
  }, [onBoundsChange]);

  if (!configured || needsDevelopmentBuild) return null;

  return (
    <MapView
      ref={map}
      style={StyleSheet.absoluteFill}
      provider={PROVIDER_GOOGLE}
      initialRegion={initialRegion}
      customMapStyle={GOOGLE_MAP_STYLE}
      rotateEnabled={false}
      pitchEnabled={false}
      minZoomLevel={3}
      maxZoomLevel={18}
      showsCompass={false}
      showsUserLocation={false}
      showsMyLocationButton={false}
      toolbarEnabled={false}
      moveOnMarkerPress={false}
      onMapReady={() => setReady(true)}
      onMapLoaded={() => {
        loaded.current = true;
        onStatusChange({ state: 'ready' });
      }}
      onRegionChange={updateBounds}
      onRegionChangeComplete={updateBounds}
      onPress={(event) => onMapPress(event.nativeEvent.coordinate)}
      onPoiClick={(event) => onMapPress(event.nativeEvent.coordinate)}
      accessibilityLabel="Google map of approximate food pickup areas. Drag to explore, pinch to zoom."
    />
  );
}
