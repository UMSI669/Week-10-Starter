/**
 * Row components for the Discover list. Each one reports to listStats so the
 * Filters sheet can show how many cells were created vs. recycled.
 */
import { Canvas, Circle, LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { OccupancyRing } from '@/components/skia/OccupancyRing';
import { Icon, IconName } from '@/components/ui/Icon';
import { colors, radius, spacing, type } from '@/constants/theme';
import { Donor, FoodCategory, FoodListing } from '@/types/food';

import { DonorAvatar } from './DonorBadge';
import { DiscoverRow } from './discoverRows';
import { FoodCard } from './FoodCard';
import { useCellTracking } from './listStats';
import { CATEGORY_COLORS } from './occupancy';

export const GUTTER = spacing.lg;
export const GAP = spacing.md;

const CATEGORY_ICONS: Record<FoodCategory, IconName> = {
  Groceries: 'groceries',
  Baking: 'baking',
  Meals: 'meals',
};

const CATEGORY_BLURBS: Record<FoodCategory, string> = {
  Groceries: 'Produce, dairy & pantry staples',
  Baking: 'Fresh bread, sweets & ingredients',
  Meals: 'Home-cooked & restaurant dishes',
};

export interface CellContext {
  cardWidth: number;
  rowWidth: number;
  favorites: Set<string>;
  canReserve: boolean;
  selectedId: string | null;
  isReserved: (listingId: string) => boolean;
  onOpen: (l: FoodListing) => void;
  onToggleFavorite: (listingId: string) => void;
  onReserve: (l: FoodListing) => void;
  onSpotlight: (donor: Donor) => void;
}

export function DiscoverCell({ row, ctx }: { row: DiscoverRow; ctx: CellContext }) {
  switch (row.type) {
    case 'header':
      return <HeaderCell row={row} />;
    case 'cards':
      return <CardsCell row={row} ctx={ctx} />;
    case 'promo':
      return <PromoCell row={row} ctx={ctx} />;
  }
}

function HeaderCell({ row }: { row: Extract<DiscoverRow, { type: 'header' }> }) {
  useCellTracking(row.key);
  const pct = row.total ? Math.round((row.claimed / row.total) * 100) : 0;
  return (
    <View style={styles.header}>
      <View style={styles.headerIcon}>
        <Icon name={CATEGORY_ICONS[row.category]} size={18} color={colors.sage700} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={type.heading}>{row.category}</Text>
        <Text style={type.caption}>{CATEGORY_BLURBS[row.category]}</Text>
      </View>
      <View style={{ alignItems: 'center' }} accessibilityLabel={`${row.count} listings, ${pct} percent claimed`}>
        <OccupancyRing
          size={44}
          strokeWidth={5}
          total={row.total}
          segments={[{ key: 'claimed', value: row.claimed, color: CATEGORY_COLORS[row.category] }]}>
          <Text style={styles.headerCount}>{row.count}</Text>
        </OccupancyRing>
      </View>
    </View>
  );
}

function CardsCell({ row, ctx }: { row: Extract<DiscoverRow, { type: 'cards' }>; ctx: CellContext }) {
  useCellTracking(row.key);
  return (
    <View style={styles.cardsRow}>
      {row.listings.map((l) => (
        <FoodCard
          key={l.id}
          listing={l}
          width={ctx.cardWidth}
          isFavorite={ctx.favorites.has(l.id)}
          isReserved={ctx.isReserved(l.id)}
          canReserve={ctx.canReserve}
          isSelected={ctx.selectedId === l.id}
          onPress={ctx.onOpen}
          onToggleFavorite={ctx.onToggleFavorite}
          onReserve={ctx.onReserve}
        />
      ))}
    </View>
  );
}

function PromoCell({ row, ctx }: { row: Extract<DiscoverRow, { type: 'promo' }>; ctx: CellContext }) {
  useCellTracking(row.key);
  const w = ctx.rowWidth;
  const h = 92;
  const accent = CATEGORY_COLORS[row.category];
  return (
    <Pressable
      onPress={() => ctx.onSpotlight(row.donor)}
      accessibilityRole="button"
      accessibilityLabel={`See all food from ${row.donor.name}`}
      style={({ pressed }) => [styles.promo, { width: w, height: h }, pressed && { opacity: 0.9 }]}>
      {/* Skia background: deep sage gradient with soft accent circles */}
      <Canvas style={StyleSheet.absoluteFill}>
        <RoundedRect x={0} y={0} width={w} height={h} r={radius.lg}>
          <LinearGradient start={vec(0, 0)} end={vec(w, h)} colors={[colors.business, colors.sage600]} />
        </RoundedRect>
        <Circle cx={w - 30} cy={18} r={56} color={accent} opacity={0.35} />
        <Circle cx={w - 90} cy={h + 10} r={40} color={colors.white} opacity={0.08} />
      </Canvas>
      <DonorAvatar donor={row.donor} size={44} />
      <View style={{ flex: 1 }}>
        <Text style={styles.promoKicker}>Business spotlight</Text>
        <Text style={styles.promoTitle} numberOfLines={1}>
          {row.donor.name}
        </Text>
        <Text style={styles.promoBody} numberOfLines={1}>
          {row.count} {row.category.toLowerCase()} listing{row.count === 1 ? '' : 's'} · {row.donor.businessKind}
        </Text>
      </View>
      <Icon name="chevronRight" size={16} color={colors.white} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: GUTTER,
    paddingVertical: spacing.sm,
    backgroundColor: colors.cream,
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.sage100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCount: { fontSize: 14, fontWeight: '800', color: colors.sage700 },

  cardsRow: {
    flexDirection: 'row',
    gap: GAP,
    paddingHorizontal: GUTTER,
    marginBottom: GAP,
  },

  promo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: GUTTER,
    marginBottom: GAP,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  promoKicker: { fontSize: 11, fontWeight: '800', color: colors.honeySoft, textTransform: 'uppercase', letterSpacing: 0.6 },
  promoTitle: { fontSize: 17, fontWeight: '800', color: colors.white, marginTop: 1 },
  promoBody: { fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.82)', marginTop: 1 },
});
