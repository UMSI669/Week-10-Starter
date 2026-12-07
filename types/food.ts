export type FoodCategory = 'Groceries' | 'Baking' | 'Meals';
export type CategoryFilter = 'All' | FoodCategory;

export type AccountType = 'personal' | 'business';

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface Donor {
  id: string;
  name: string;
  type: AccountType;
  /** e.g. "Bakery", "Grocery store" — business donors only */
  businessKind?: string;
  rating: number;
  verified: boolean;
  initials: string;
}

export interface FoodListing {
  id: string;
  title: string;
  description: string;
  category: FoodCategory;
  image: string;
  donor: Donor;
  /** Approximate distance — exact address is never shown before reservation. */
  distanceMiles: number;
  /** Privacy-safe pickup area, e.g. "Near Kerrytown". */
  pickupArea: string;
  /** Public area coordinate, never a donor's private address. */
  publicCoordinate: Coordinate;
  quantityLabel: string;
  portionsLeft: number;
  portionsTotal: number;
  pickupWindow: string;
  /** Hours until the listing expires; drives the "ending soon" state. */
  expiresInHours: number;
  dateLabel: string;
  allergens: string[];
  storage: string;
  tags: string[];
  postedAgo: string;
}

export interface Reservation {
  id: string;
  listingId: string;
  pickupSlot: string;
  status: 'pending' | 'confirmed' | 'completed' | 'canceled';
  createdAt: number;
}
