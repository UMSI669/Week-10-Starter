import type { Coordinate } from '@/types/food';

/** Approximate neighborhood centers, not household or business addresses. */
export const PICKUP_AREAS: Record<string, Coordinate> = {
  'Near Kerrytown': { latitude: 42.287, longitude: -83.748 },
  'Burns Park area': { latitude: 42.265, longitude: -83.732 },
  'Old West Side': { latitude: 42.277, longitude: -83.763 },
  Downtown: { latitude: 42.279, longitude: -83.748 },
  'Main Street area': { latitude: 42.274, longitude: -83.75 },
  'Water Hill': { latitude: 42.294, longitude: -83.759 },
  Northside: { latitude: 42.305, longitude: -83.739 },
  'South University': { latitude: 42.275, longitude: -83.735 },
  'Lower Town': { latitude: 42.292, longitude: -83.733 },
};
