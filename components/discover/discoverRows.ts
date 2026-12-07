/**
 * Discover's list data: a flat array of typed rows.
 *
 *   header → sticky category header (Skia ring shows % of portions claimed)
 *   cards  → a grid row of up to 2 food cards
 *   promo  → a business-donor spotlight banner (different height + type)
 *
 * The same rows feed FlashList or FlatList, so switching engines is a fair
 * comparison. Different `type`s let FlashList keep a separate recycling pool
 * for each kind of row.
 */
import { CATEGORIES } from '@/data/mockListings';
import { Donor, FoodCategory, FoodListing } from '@/types/food';

import { claimedPortions } from './occupancy';

export type DiscoverRow =
  | { type: 'header'; key: string; category: FoodCategory; count: number; claimed: number; total: number }
  | { type: 'cards'; key: string; listings: FoodListing[] }
  | { type: 'promo'; key: string; category: FoodCategory; donor: Donor; count: number };

/** The business donor with the most listings in a category, if any. */
function topBusiness(listings: FoodListing[]) {
  const counts = new Map<string, { donor: Donor; count: number }>();
  for (const l of listings) {
    if (l.donor.type !== 'business') continue;
    const cur = counts.get(l.donor.id) ?? { donor: l.donor, count: 0 };
    cur.count++;
    counts.set(l.donor.id, cur);
  }
  let best: { donor: Donor; count: number } | undefined;
  counts.forEach((v) => {
    if (!best || v.count > best.count) best = v;
  });
  return best;
}

/** `listings` should already be filtered + sorted. */
export function buildDiscoverRows(listings: FoodListing[], showPromos: boolean): DiscoverRow[] {
  const rows: DiscoverRow[] = [];
  for (const category of CATEGORIES) {
    const items = listings.filter((l) => l.category === category);
    if (items.length === 0) continue;

    rows.push({
      type: 'header',
      key: `header-${category}`,
      category,
      count: items.length,
      claimed: items.reduce((s, l) => s + claimedPortions(l), 0),
      total: items.reduce((s, l) => s + l.portionsTotal, 0),
    });

    const spotlight = showPromos ? topBusiness(items) : undefined;
    for (let i = 0; i < items.length; i += 2) {
      const pair = items.slice(i, i + 2);
      rows.push({ type: 'cards', key: pair.map((l) => l.id).join('|'), listings: pair });
      // Spotlight banner after the first row of each category.
      if (i === 0 && spotlight) {
        rows.push({
          type: 'promo',
          key: `promo-${category}-${spotlight.donor.id}`,
          category,
          donor: spotlight.donor,
          count: spotlight.count,
        });
      }
    }
  }
  return rows;
}

export function stickyHeaderIndices(rows: DiscoverRow[]) {
  const out: number[] = [];
  rows.forEach((r, i) => {
    if (r.type === 'header') out.push(i);
  });
  return out;
}
