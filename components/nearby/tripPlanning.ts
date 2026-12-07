import type { Coordinate } from '../../types/food';
import type { TripTravelMode } from '../../types/trip';
import { distanceMiles, isCoordinate } from './mapGeometry.ts';

export interface TripStop {
  id: string;
  title: string;
  publicCoordinate: Coordinate;
}

export interface TripSection {
  url: string;
  startLabel: string;
  endLabel: string;
  stopIds: string[];
}

export function coordinateQuery(coordinate: Coordinate) {
  if (!isCoordinate(coordinate)) throw new Error('This location is not valid. Choose a different location.');
  return `${coordinate.latitude.toFixed(6)},${coordinate.longitude.toFixed(6)}`;
}

export function homeCoordinate(query: string): Coordinate | null {
  const match = query.trim().match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const coordinate = { latitude: Number(match[1]), longitude: Number(match[2]) };
  return isCoordinate(coordinate) ? coordinate : null;
}

export function homeQueryError(query: string): string | null {
  const value = query.trim();
  if (!value) return 'Set your home address or location first.';
  if (value.length < 3 || value.length > 200 || /[\u0000-\u001f\u007f]/.test(value)) {
    return 'Enter a complete home address (up to 200 characters) or latitude,longitude.';
  }
  if (/^[+\-\d.\s]+,[+\-\d.\s]+$/.test(value) && !homeCoordinate(value)) {
    return 'Latitude must be between −90 and 90, and longitude between −180 and 180.';
  }
  return null;
}

/** Split a closed trip into links with at most 3 waypoints (mobile-browser limit).
 * Each section's destination becomes the next origin. No pickup is dropped.
 */
export function buildPickupTrip(home: string, stops: readonly TripStop[], mode: TripTravelMode): TripSection[] {
  const error = homeQueryError(home);
  if (error) throw new Error(error);
  if (!['driving', 'walking', 'bicycling'].includes(mode)) throw new Error('Choose a supported travel mode.');
  if (!stops.length) throw new Error('Add at least one pickup to your trip.');
  if (new Set(stops.map((stop) => stop.id)).size !== stops.length) throw new Error('A pickup can only appear once in a trip.');
  const start = { query: home.trim(), label: 'Home', id: null as string | null };
  const destinations = [
    ...stops.map((stop, index) => ({ query: coordinateQuery(stop.publicCoordinate), label: `Stop ${index + 1}`, id: stop.id })),
    start,
  ];
  const sections: TripSection[] = [];
  let origin = start;
  for (let offset = 0; offset < destinations.length; offset += 4) {
    const targets = destinations.slice(offset, offset + 4);
    const destination = targets[targets.length - 1];
    const params = new URLSearchParams({
      api: '1', origin: origin.query, destination: destination.query,
      travelmode: mode, dir_action: 'navigate',
    });
    if (targets.length > 1) params.set('waypoints', targets.slice(0, -1).map((target) => target.query).join('|'));
    const url = `https://www.google.com/maps/dir/?${params}`;
    if (url.length > 2048) throw new Error('Your home address is too long for navigation. Use a shorter address or coordinates.');
    sections.push({ url, startLabel: origin.label, endLabel: destination.label, stopIds: targets.flatMap((target) => target.id ? [target.id] : []) });
    origin = destination;
  }
  return sections;
}

export function tripDistance(home: Coordinate, stops: readonly TripStop[]) {
  const points = [home, ...stops.map((stop) => stop.publicCoordinate), home];
  return points.slice(1).reduce((sum, point, index) => sum + distanceMiles(points[index], point), 0);
}

/** Distance-based suggestion only; Google Maps calculates actual roads and times. */
export function suggestStopOrder(home: Coordinate, stops: readonly TripStop[]): string[] {
  if (!isCoordinate(home) || stops.some((stop) => !isCoordinate(stop.publicCoordinate))) {
    throw new Error('Valid locations are needed to suggest an order.');
  }
  const remaining = [...stops];
  const nearest: TripStop[] = [];
  let from = home;
  while (remaining.length) {
    let best = 0;
    for (let index = 1; index < remaining.length; index++) {
      if (distanceMiles(from, remaining[index].publicCoordinate) < distanceMiles(from, remaining[best].publicCoordinate)) best = index;
    }
    const [next] = remaining.splice(best, 1);
    nearest.push(next);
    from = next.publicCoordinate;
  }
  // Never replace a user's existing order with a longer straight-line circuit.
  let best = tripDistance(home, nearest) < tripDistance(home, stops) ? nearest : [...stops];
  for (let pass = 0; pass < 8; pass++) {
    let improved = false;
    for (let first = 0; first < best.length - 1; first++) {
      for (let last = first + 1; last < best.length; last++) {
        const before = first === 0 ? home : best[first - 1].publicCoordinate;
        const after = last === best.length - 1 ? home : best[last + 1].publicCoordinate;
        const firstPoint = best[first].publicCoordinate;
        const lastPoint = best[last].publicCoordinate;
        const oldEdges = distanceMiles(before, firstPoint) + distanceMiles(lastPoint, after);
        const newEdges = distanceMiles(before, lastPoint) + distanceMiles(firstPoint, after);
        if (newEdges + 1e-8 < oldEdges) {
          best = [...best.slice(0, first), ...best.slice(first, last + 1).reverse(), ...best.slice(last + 1)];
          improved = true;
        }
      }
    }
    if (!improved) break;
  }
  return best.map((stop) => stop.id);
}
