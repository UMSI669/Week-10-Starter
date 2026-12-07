import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

import { isCoordinate } from '@/components/nearby/mapGeometry';
import { usePantry } from '@/context/PantryContext';

/** Request foreground location only. No background tracking or stored GPS history. */
export function useNearbyLocation() {
  const { setSearchOrigin } = usePantry();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const requestId = useRef(0);
  const active = useRef(false);

  const locate = useCallback(async (prompt = true) => {
    if (active.current) return;
    active.current = true;
    const id = ++requestId.current;
    setBusy(true);
    setMessage(null);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const permission = prompt
        ? await Location.requestForegroundPermissionsAsync()
        : await Location.getForegroundPermissionsAsync();
      if (id !== requestId.current) return;
      if (!permission.granted) {
        if (prompt) setMessage(permission.canAskAgain
          ? 'Location was not shared. You can still explore Ann Arbor.'
          : 'Location is off. Enable it in your device settings, or explore Ann Arbor.');
        return;
      }
      const position = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('Location timed out')), 15000);
        }),
      ]);
      if (id !== requestId.current) return;
      if (!isCoordinate(position.coords)) throw new Error('Invalid location');
      const coordinate = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setSearchOrigin(coordinate, true);
      return coordinate;
    } catch {
      if (id === requestId.current) setMessage('Could not get your location. Try again, or explore Ann Arbor.');
    } finally {
      if (timer) clearTimeout(timer);
      if (id === requestId.current) {
        active.current = false;
        setBusy(false);
      }
    }
  }, [setSearchOrigin]);

  useEffect(() => {
    // Reuse an existing grant without showing a permission prompt on entry.
    void locate(false);
    return () => { requestId.current++; active.current = false; };
  }, [locate]);

  return { busy, message, locate };
}
