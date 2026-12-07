import type { Coordinate } from '@/types/food';

export const METERS_PER_MILE = 1609.344;
export const PRIVACY_RADIUS_MI = 0.22;
export const DEFAULT_CENTER: Coordinate = { latitude: 42.287, longitude: -83.748 };
const EARTH_RADIUS_MI = 3958.7613;
const radians = (degrees: number) => degrees * Math.PI / 180;
const degrees = (angle: number) => angle * 180 / Math.PI;

export interface MapRegion extends Coordinate {
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface MapPoint { x: number; y: number }

export function isCoordinate(value: Coordinate | undefined): value is Coordinate {
  return !!value && Number.isFinite(value.latitude) && Number.isFinite(value.longitude)
    && Math.abs(value.latitude) <= 90 && Math.abs(value.longitude) <= 180;
}

/** Great-circle distance, independent of camera position and zoom. */
export function distanceMiles(a: Coordinate, b: Coordinate) {
  const lat = radians(b.latitude - a.latitude);
  const lng = radians(b.longitude - a.longitude);
  const h = Math.sin(lat / 2) ** 2
    + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(lng / 2) ** 2;
  return 2 * EARTH_RADIUS_MI * Math.asin(Math.sqrt(Math.min(1, h)));
}

/** Web Mercator world coordinates; Google Maps uses the same projection. */
export function mercatorY(latitude: number) {
  const lat = radians(Math.max(-85.05112878, Math.min(85.05112878, latitude)));
  return (1 - Math.log(Math.tan(Math.PI / 4 + lat / 2)) / Math.PI) / 2;
}

function latitudeForY(y: number) {
  return degrees(Math.atan(Math.sinh(Math.PI * (1 - 2 * y))));
}

export function regionBounds(region: MapRegion): MapBounds {
  // Android can report a negative longitude delta across the date line.
  const span = ((region.longitudeDelta % 360) + 360) % 360 || 360;
  const wrap = (longitude: number) => ((longitude + 540) % 360) - 180;
  return {
    north: region.latitude + region.latitudeDelta / 2,
    south: region.latitude - region.latitudeDelta / 2,
    west: wrap(region.longitude - span / 2),
    east: wrap(region.longitude + span / 2),
  };
}

export function projectCoordinate(coordinate: Coordinate, bounds: MapBounds, width: number, height: number): MapPoint {
  const span = ((bounds.east - bounds.west) % 360 + 360) % 360 || 360;
  // Choose the world copy nearest the camera, including across the date line.
  const middle = bounds.west + span / 2;
  const lng = middle + ((coordinate.longitude - middle + 540) % 360) - 180;
  const north = mercatorY(bounds.north);
  const south = mercatorY(bounds.south);
  return {
    x: (lng - bounds.west) / span * width,
    y: (mercatorY(coordinate.latitude) - north) / Math.max(1e-12, south - north) * height,
  };
}

/** Fit the search circle into 76% of the shorter map dimension. */
export function regionForRadius(center: Coordinate, radiusMiles: number, width: number, height: number): MapRegion {
  const ringPixels = Math.min(width, height) * 0.38;
  const latitude = Math.max(-85, Math.min(85, center.latitude));
  const worldPerMile = 1 / (2 * Math.PI * EARTH_RADIUS_MI * Math.cos(radians(latitude)));
  const scale = ringPixels / (Math.max(0.01, radiusMiles) * worldPerMile);
  const y = mercatorY(latitude);
  const north = latitudeForY(y - height / scale / 2);
  const south = latitudeForY(y + height / scale / 2);
  return {
    latitude: (north + south) / 2,
    longitude: center.longitude,
    latitudeDelta: north - south,
    longitudeDelta: Math.min(359.99, width / scale * 360),
  };
}

export function radiusInPixels(center: Coordinate, radiusMiles: number, bounds: MapBounds, width: number) {
  const span = ((bounds.east - bounds.west) % 360 + 360) % 360 || 360;
  return radiusMiles / EARTH_RADIUS_MI
    / (2 * Math.PI * Math.cos(radians(center.latitude))) / (span / 360) * width;
}

/** All markers within a 30pt hit area, sorted nearest first. */
export function hitTest(points: { id: string; point: MapPoint }[], tap: MapPoint) {
  return points.map(({ id, point }) => ({ id, distance: Math.hypot(point.x - tap.x, point.y - tap.y) }))
    .filter(({ distance }) => distance <= 30)
    .sort((a, b) => a.distance - b.distance);
}
