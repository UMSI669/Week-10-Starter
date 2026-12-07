/**
 * Occupancy = how many portions have been claimed out of everything shared.
 * Feeds the Skia OccupancyRing on the Developer Lab and in sticky list headers.
 */
import { colors } from '@/constants/theme';
import { CATEGORIES } from '@/data/mockListings';
import { FoodCategory, FoodListing } from '@/types/food';

export const CATEGORY_COLORS: Record<FoodCategory, string> = {
  Groceries: colors.sage600,
  Baking: colors.honey,
  Meals: colors.terracotta,
};

export interface CategoryOccupancy {
  category: FoodCategory;
  claimed: number;
  total: number;
}

export function claimedPortions(l: FoodListing) {
  return Math.max(0, l.portionsTotal - l.portionsLeft);
}

export function occupancyByCategory(listings: FoodListing[]): CategoryOccupancy[] {
  return CATEGORIES.map((category) => {
    const inCat = listings.filter((l) => l.category === category);
    return {
      category,
      claimed: inCat.reduce((sum, l) => sum + claimedPortions(l), 0),
      total: inCat.reduce((sum, l) => sum + l.portionsTotal, 0),
    };
  });
}
