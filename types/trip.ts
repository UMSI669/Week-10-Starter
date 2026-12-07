export type TripTravelMode = 'driving' | 'walking' | 'bicycling';

export interface PickupTrip {
  /** Session-only home address or latitude,longitude. */
  homeQuery: string;
  stopIds: string[];
  travelMode: TripTravelMode;
}
