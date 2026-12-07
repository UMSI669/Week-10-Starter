import { useEffect, useRef, useState } from 'react';

import { loadGoogleMaps, onGoogleMapsAuthFailure } from './googleMaps.web';
import { regionBounds, regionForRadius } from './mapGeometry';
import { GOOGLE_MAP_STYLE } from './mapStyle';
import type { MapSurfaceProps } from './mapTypes';

export function MapSurface(props: MapSurfaceProps) {
  const { center, radiusMiles, width, height, recenterKey, onBoundsChange, onMapPress, onStatusChange } = props;
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const callbacks = useRef({ onBoundsChange, onMapPress, onStatusChange });
  const initialProps = useRef({ center, radiusMiles, width, height });
  const [ready, setReady] = useState(false);
  useEffect(() => { callbacks.current = { onBoundsChange, onMapPress, onStatusChange }; });

  useEffect(() => {
    const key = process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY?.trim();
    if (!key) {
      callbacks.current.onStatusChange({ state: 'error', message: 'Google Maps is not configured yet. You can still browse nearby pickups below.' });
      return;
    }
    let disposed = false;
    let failed = false;
    let frame = 0;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let instance: google.maps.Map | null = null;
    const listeners: google.maps.MapsEventListener[] = [];
    const fail = () => {
      failed = true;
      if (!disposed) callbacks.current.onStatusChange({ state: 'error', message: 'Google Maps could not load. Check your connection or try again later.' });
    };
    const unsubscribe = onGoogleMapsAuthFailure(fail);
    callbacks.current.onStatusChange({ state: 'loading' });
    void loadGoogleMaps(key).then((maps) => {
      if (disposed || !host.current) return;
      const initial = initialProps.current;
      instance = new maps.Map(host.current, {
        center: { lat: initial.center.latitude, lng: initial.center.longitude },
        zoom: 12,
        styles: GOOGLE_MAP_STYLE,
        disableDefaultUI: true,
        zoomControl: true,
        fullscreenControl: false,
        clickableIcons: false,
        gestureHandling: 'cooperative',
        heading: 0,
        tilt: 0,
        minZoom: 3,
        maxZoom: 18,
        mapTypeId: 'roadmap',
      });
      map.current = instance;
      const updateBounds = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const bounds = instance?.getBounds();
          if (disposed || !bounds) return;
          const ne = bounds.getNorthEast();
          const sw = bounds.getSouthWest();
          callbacks.current.onBoundsChange({ north: ne.lat(), south: sw.lat(), east: ne.lng(), west: sw.lng() });
        });
      };
      listeners.push(instance.addListener('bounds_changed', updateBounds));
      listeners.push(instance.addListener('click', (event: google.maps.MapMouseEvent) => {
        if (event.latLng) callbacks.current.onMapPress({ latitude: event.latLng.lat(), longitude: event.latLng.lng() });
      }));
      listeners.push(maps.event.addListenerOnce(instance, 'tilesloaded', () => {
        if (!disposed && !failed) {
          if (timeout) clearTimeout(timeout);
          updateBounds();
          callbacks.current.onStatusChange({ state: 'ready' });
        }
      }));
      timeout = setTimeout(fail, 20000);
      setReady(true);
    }).catch(fail);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      if (timeout) clearTimeout(timeout);
      unsubscribe();
      listeners.forEach((listener) => listener.remove());
      if (instance) google.maps.event.clearInstanceListeners(instance);
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready || !map.current) return;
    const bounds = regionBounds(regionForRadius(center, radiusMiles, width, height));
    map.current.fitBounds(bounds, 0);
  }, [center, radiusMiles, width, height, recenterKey, ready]);

  return <div ref={host} role="region" aria-label="Google map of approximate food pickup areas"
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />;
}
