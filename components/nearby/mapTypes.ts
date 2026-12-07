import type { Coordinate } from '@/types/food';
import type { MapBounds } from './mapGeometry';

export type MapStatus = { state: 'loading' } | { state: 'ready' } | { state: 'error'; message: string };

export interface MapSurfaceProps {
  center: Coordinate;
  radiusMiles: number;
  width: number;
  height: number;
  recenterKey: number;
  onBoundsChange: (bounds: MapBounds) => void;
  onMapPress: (coordinate: Coordinate) => void;
  onStatusChange: (status: MapStatus) => void;
}
