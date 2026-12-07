/**
 * Shared, in-memory app state for the PantryShare prototype.
 * Everything here is mock/local — swap these actions for API calls later.
 */
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';

import { INITIAL_LISTINGS } from '@/data/mockListings';
import { DEFAULT_CENTER, distanceMiles, isCoordinate } from '@/components/nearby/mapGeometry';
import { AccountType, Coordinate, FoodListing, Reservation } from '@/types/food';
import type { PickupTrip, TripTravelMode } from '@/types/trip';

interface PantryState {
  listings: FoodListing[];
  favorites: Set<string>;
  reservations: Reservation[];
  accountType: AccountType;
  searchOrigin: Coordinate;
  isUsingDeviceLocation: boolean;
  pickupTrip: PickupTrip;
}

interface PantryActions {
  toggleFavorite: (listingId: string) => void;
  isFavorite: (listingId: string) => boolean;
  reserveListing: (listingId: string, pickupSlot: string) => Reservation | null;
  getReservationFor: (listingId: string) => Reservation | undefined;
  getListing: (listingId: string) => FoodListing | undefined;
  addListing: (listing: FoodListing) => void;
  removeListing: (listingId: string) => void;
  setAccountType: (type: AccountType) => void;
  resetDemo: () => void;
  setSearchOrigin: (coordinate: Coordinate, isDeviceLocation: boolean) => void;
  setTripHome: (homeQuery: string) => void;
  setTripTravelMode: (travelMode: TripTravelMode) => void;
  setTripStops: (ids: string[]) => void;
  toggleTripStop: (id: string) => void;
  clearTrip: () => void;
}

type PantryContextValue = PantryState & PantryActions;

const PantryContext = createContext<PantryContextValue | null>(null);

const initialState = (): PantryState => ({
  listings: INITIAL_LISTINGS,
  favorites: new Set(['l-05', 'l-14']),
  reservations: [],
  accountType: 'personal',
  searchOrigin: DEFAULT_CENTER,
  isUsingDeviceLocation: false,
  pickupTrip: { homeQuery: '', stopIds: [], travelMode: 'driving' },
});

export function PantryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PantryState>(initialState);
  const listings = useMemo(() => state.listings.map((listing) => ({
    ...listing,
    distanceMiles: distanceMiles(state.searchOrigin, listing.publicCoordinate),
  })), [state.listings, state.searchOrigin]);

  const setSearchOrigin = useCallback((searchOrigin: Coordinate, isUsingDeviceLocation: boolean) => {
    if (isCoordinate(searchOrigin)) setState((s) => ({ ...s, searchOrigin, isUsingDeviceLocation }));
  }, []);

  const setTripHome = useCallback((homeQuery: string) => {
    setState((s) => ({ ...s, pickupTrip: { ...s.pickupTrip, homeQuery } }));
  }, []);
  const setTripTravelMode = useCallback((travelMode: TripTravelMode) => {
    setState((s) => ({ ...s, pickupTrip: { ...s.pickupTrip, travelMode } }));
  }, []);
  const setTripStops = useCallback((ids: string[]) => {
    setState((s) => ({ ...s, pickupTrip: {
      ...s.pickupTrip,
      stopIds: [...new Set(ids)].filter((id) => s.listings.some((listing) => listing.id === id && isCoordinate(listing.publicCoordinate))),
    } }));
  }, []);
  const toggleTripStop = useCallback((id: string) => {
    setState((s) => {
      if (!s.listings.some((listing) => listing.id === id && isCoordinate(listing.publicCoordinate))) return s;
      const stopIds = s.pickupTrip.stopIds.includes(id)
        ? s.pickupTrip.stopIds.filter((stopId) => stopId !== id) : [...s.pickupTrip.stopIds, id];
      return { ...s, pickupTrip: { ...s.pickupTrip, stopIds } };
    });
  }, []);
  const clearTrip = useCallback(() => {
    setState((s) => ({ ...s, pickupTrip: { homeQuery: '', stopIds: [], travelMode: 'driving' } }));
  }, []);

  const toggleFavorite = useCallback((listingId: string) => {
    setState((s) => {
      const favorites = new Set(s.favorites);
      if (favorites.has(listingId)) favorites.delete(listingId);
      else favorites.add(listingId);
      return { ...s, favorites };
    });
  }, []);

  const reserveListing = useCallback(
    (listingId: string, pickupSlot: string) => {
      const listing = state.listings.find((l) => l.id === listingId);
      // Business accounts can only donate, and sold-out listings can't be reserved.
      if (!listing || state.accountType === 'business' || listing.portionsLeft <= 0) return null;

      const reservation: Reservation = {
        id: `r-${Date.now()}`,
        listingId,
        pickupSlot,
        status: 'pending',
        createdAt: Date.now(),
      };
      setState((s) => ({
        ...s,
        reservations: [reservation, ...s.reservations],
        listings: s.listings.map((l) =>
          l.id === listingId ? { ...l, portionsLeft: Math.max(0, l.portionsLeft - 1) } : l,
        ),
      }));
      return reservation;
    },
    [state.listings, state.accountType],
  );

  const addListing = useCallback((listing: FoodListing) => {
    setState((s) => ({ ...s, listings: [listing, ...s.listings] }));
  }, []);

  const removeListing = useCallback((listingId: string) => {
    setState((s) => ({ ...s, listings: s.listings.filter((l) => l.id !== listingId),
      pickupTrip: { ...s.pickupTrip, stopIds: s.pickupTrip.stopIds.filter((id) => id !== listingId) },
    }));
  }, []);

  const setAccountType = useCallback((accountType: AccountType) => {
    setState((s) => ({ ...s, accountType }));
  }, []);

  const resetDemo = useCallback(() => setState(initialState()), []);

  const value = useMemo<PantryContextValue>(
    () => ({
      ...state,
      listings,
      toggleFavorite,
      isFavorite: (id) => state.favorites.has(id),
      reserveListing,
      getReservationFor: (id) =>
        state.reservations.find((r) => r.listingId === id && r.status !== 'canceled'),
      getListing: (id) => listings.find((l) => l.id === id),
      addListing,
      removeListing,
      setAccountType,
      resetDemo,
      setSearchOrigin,
      setTripHome,
      setTripTravelMode,
      setTripStops,
      toggleTripStop,
      clearTrip,
    }),
    [state, listings, toggleFavorite, reserveListing, addListing, removeListing, setAccountType, resetDemo, setSearchOrigin,
      setTripHome, setTripTravelMode, setTripStops, toggleTripStop, clearTrip],
  );

  return <PantryContext.Provider value={value}>{children}</PantryContext.Provider>;
}

export function usePantry() {
  const ctx = useContext(PantryContext);
  if (!ctx) throw new Error('usePantry must be used inside <PantryProvider>');
  return ctx;
}
