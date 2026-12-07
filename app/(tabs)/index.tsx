import { FlashList } from '@shopify/flash-list';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CellContext, DiscoverCell, GAP, GUTTER } from '@/components/discover/DiscoverCells';
import { buildDiscoverRows, DiscoverRow, stickyHeaderIndices } from '@/components/discover/discoverRows';
import { EmptyState } from '@/components/discover/EmptyState';
import { FilterSheet, ListEngine } from '@/components/discover/FilterSheet';
import { activeFilterCount, applyFilters, DEFAULT_FILTERS, DiscoverFilters } from '@/components/discover/filters';
import { resetListStats } from '@/components/discover/listStats';
import { ReserveSheet } from '@/components/discover/ReserveSheet';
import { AuroraBackdrop } from '@/components/skia/AuroraBackdrop';
import { RescueJar } from '@/components/skia/RescueJar';
import { Chip } from '@/components/ui/Chip';
import { Icon, IconName } from '@/components/ui/Icon';
import { colors, radius, shadow, spacing, type } from '@/constants/theme';
import { usePantry } from '@/context/PantryContext';
import { CATEGORIES } from '@/data/mockListings';
import { CategoryFilter, Donor, FoodListing } from '@/types/food';

const WEEKLY_GOAL_LB = 60;

const CATEGORY_ICONS: Record<CategoryFilter, IconName> = {
  All: 'all',
  Groceries: 'groceries',
  Baking: 'baking',
  Meals: 'meals',
};

const keyExtractor = (row: DiscoverRow) => row.key;
const getItemType = (row: DiscoverRow) => row.type;

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DiscoverScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const { listings, favorites, reservations, accountType, toggleFavorite, isUsingDeviceLocation } = usePantry();

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<DiscoverFilters>(DEFAULT_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [reserveTarget, setReserveTarget] = useState<FoodListing | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [engine, setEngine] = useState<ListEngine>('flash');

  // Other screens (e.g. AI Recipes → "find nearby") can open Discover with a search.
  const { q } = useLocalSearchParams<{ q?: string }>();
  useEffect(() => {
    if (q) setQuery(q);
  }, [q]);

  const filtered = useMemo(
    () => applyFilters(listings, filters, query, favorites),
    [listings, filters, query, favorites],
  );
  // Spotlight banners only when browsing broadly — not when narrowing to one donor type.
  const showPromos = filters.donorType === 'all' && !filters.favoritesOnly;
  const rows = useMemo(() => buildDiscoverRows(filtered, showPromos), [filtered, showPromos]);
  const sticky = useMemo(() => stickyHeaderIndices(rows), [rows]);

  // Category counts respect every filter except category itself.
  const categoryCounts = useMemo(() => {
    const base = applyFilters(listings, { ...filters, category: 'All' }, query, favorites);
    const counts: Record<CategoryFilter, number> = { All: base.length, Groceries: 0, Baking: 0, Meals: 0 };
    base.forEach((l) => counts[l.category]++);
    return counts;
  }, [listings, filters, query, favorites]);

  const filterCount = activeFilterCount(filters);
  const upcomingCount = reservations.filter((r) => r.status === 'pending' || r.status === 'confirmed').length;
  // Mock community total; each active reservation counts as ~3 lb rescued.
  const savedLb = Math.min(WEEKLY_GOAL_LB, 42 + upcomingCount * 3);

  const reservedIds = useMemo(
    () => new Set(reservations.filter((r) => r.status !== 'canceled').map((r) => r.listingId)),
    [reservations],
  );

  const openDetail = useCallback((l: FoodListing) => {
    setSelectedId(l.id);
    router.push({ pathname: '/listing/[id]', params: { id: l.id } });
  }, []);
  const openReserve = useCallback((l: FoodListing) => {
    setSelectedId(l.id);
    setReserveTarget(l);
  }, []);
  const isReserved = useCallback((id: string) => reservedIds.has(id), [reservedIds]);
  const onSpotlight = useCallback((donor: Donor) => setQuery(donor.name), []);

  const ctx = useMemo<CellContext>(
    () => ({
      cardWidth: (width - GUTTER * 2 - GAP) / 2,
      rowWidth: width - GUTTER * 2,
      favorites,
      canReserve: accountType === 'personal',
      selectedId,
      isReserved,
      onOpen: openDetail,
      onToggleFavorite: toggleFavorite,
      onReserve: openReserve,
      onSpotlight,
    }),
    [width, favorites, accountType, selectedId, isReserved, openDetail, toggleFavorite, openReserve, onSpotlight],
  );

  const renderItem = useCallback(({ item }: { item: DiscoverRow }) => <DiscoverCell row={item} ctx={ctx} />, [ctx]);

  const switchEngine = (e: ListEngine) => {
    if (e === engine) return;
    resetListStats(); // count only the new list's rows
    setEngine(e);
  };

  const resetAll = () => {
    setQuery('');
    setFilters(DEFAULT_FILTERS);
  };

  const header = (
    <View style={{ paddingTop: insets.top + spacing.sm }}>
      <AuroraBackdrop height={insets.top + 330} />

      {/* Brand bar */}
      <View style={styles.brandRow}>
        <View style={styles.logo}>
          <Icon name="leaf" size={20} color={colors.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.brand}>PantryShare</Text>
          <View style={styles.locationRow}>
            <Icon name="location" size={12} color={colors.sage600} />
            <Text style={styles.location}>{isUsingDeviceLocation ? 'Near your current location' : 'Ann Arbor · Kerrytown'}</Text>
          </View>
        </View>
        <HeaderIconButton
          icon="calendar"
          label="My Pickups"
          badge={upcomingCount}
          onPress={() => router.push('/pickups')}
        />
      </View>

      {/* Welcome */}
      <View style={styles.welcome}>
        <Text style={styles.greeting}>{greeting()} 👋</Text>
        <Text style={type.display}>Rescue something{'\n'}delicious nearby.</Text>
      </View>

      {/* Impact: liquid jar fills toward the weekly goal; each pickup you reserve adds to it */}
      <View style={styles.impact}>
        <RescueJar level={savedLb / WEEKLY_GOAL_LB} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.jarValue}>{savedLb} lb saved</Text>
          <Text style={styles.impactLabel}>
            {Math.round((savedLb / WEEKLY_GOAL_LB) * 100)}% of this week’s {WEEKLY_GOAL_LB} lb goal
          </Text>
          <View style={styles.jarStats}>
            <ImpactStat value={`${listings.length}`} label="shared nearby" />
            <View style={styles.impactDivider} />
            <ImpactStat value="126" label="neighbors" />
          </View>
        </View>
      </View>

      {/* Search + filter */}
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <Icon name="search" size={18} color={colors.inkMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search bread, eggs, pasta…"
            placeholderTextColor={colors.inkMuted}
            style={styles.searchInput}
            returnKeyType="search"
            clearButtonMode="while-editing"
            autoCorrect={false}
          />
        </View>
        <Pressable
          onPress={() => setFilterOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`Filters${filterCount ? `, ${filterCount} active` : ''}`}
          style={({ pressed }) => [
            styles.filterBtn,
            filterCount > 0 && { backgroundColor: colors.sage700 },
            pressed && { transform: [{ scale: 0.94 }] },
          ]}>
          <Icon name="filter" size={20} color={filterCount > 0 ? colors.white : colors.sage700} />
          {filterCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{filterCount}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* Categories */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {(['All', ...CATEGORIES] as CategoryFilter[]).map((c) => (
          <Chip
            key={c}
            label={c}
            icon={CATEGORY_ICONS[c]}
            count={categoryCounts[c]}
            selected={filters.category === c}
            onPress={() => setFilters((f) => ({ ...f, category: c }))}
          />
        ))}
      </ScrollView>

      {/* Active filter summary */}
      {(filterCount > 0 || query.length > 0) && (
        <View style={styles.activeRow}>
          <Text style={styles.activeText}>
            {filtered.length} result{filtered.length === 1 ? '' : 's'}
            {filters.maxDistance !== null ? ` · within ${filters.maxDistance} mi` : ''}
            {filters.donorType === 'business' ? ' · businesses' : ''}
            {filters.donorType === 'personal' ? ' · neighbors' : ''}
            {filters.favoritesOnly ? ' · favorites' : ''}
          </Text>
          <Pressable onPress={resetAll} hitSlop={8}>
            <Text style={styles.clear}>Clear all</Text>
          </Pressable>
        </View>
      )}
    </View>
  );

  const empty = (
    <EmptyState
      icon={filters.favoritesOnly ? 'heart' : 'search'}
      title={filters.favoritesOnly ? 'No favorites match' : 'Nothing nearby… yet'}
      message={
        query
          ? `We couldn’t find “${query}” with these filters. Try widening your distance or clearing filters.`
          : 'Try a wider distance or a different category — new food is shared every hour.'
      }
      actionLabel="Reset filters"
      onAction={resetAll}
    />
  );

  const listProps = {
    data: rows,
    renderItem,
    keyExtractor,
    stickyHeaderIndices: sticky,
    extraData: ctx,
    ListHeaderComponent: header,
    ListEmptyComponent: empty,
    contentContainerStyle: { paddingBottom: spacing.xxxl },
    keyboardShouldPersistTaps: 'handled' as const,
    keyboardDismissMode: 'on-drag' as const,
    showsVerticalScrollIndicator: false,
  };

  return (
    <View style={styles.screen}>
      {engine === 'flash' ? (
        // getItemType gives headers, card rows, and banners their own recycling pools.
        <FlashList key="flash" {...listProps} getItemType={getItemType} />
      ) : (
        <FlatList key="flat" {...listProps} />
      )}

      <FilterSheet
        visible={filterOpen}
        value={filters}
        onClose={() => setFilterOpen(false)}
        onApply={(f) => {
          setFilters(f);
          setFilterOpen(false);
        }}
        previewCount={(f) => applyFilters(listings, f, query, favorites).length}
        engine={engine}
        onEngineChange={switchEngine}
      />

      <ReserveSheet listing={reserveTarget} onClose={() => setReserveTarget(null)} />
    </View>
  );
}

function HeaderIconButton({
  icon,
  label,
  badge,
  onPress,
}: {
  icon: IconName;
  label: string;
  badge?: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.7 }]}>
      <Icon name={icon} size={20} color={colors.sage700} />
      {!!badge && (
        <View style={styles.headerBadge}>
          <Text style={styles.headerBadgeText}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

function ImpactStat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={styles.impactValue}>{value}</Text>
      <Text style={styles.impactLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: GUTTER,
  },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.sage600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { fontSize: 20, fontWeight: '800', color: colors.sage900, letterSpacing: -0.3 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 1 },
  location: { fontSize: 13, fontWeight: '600', color: colors.sage600 },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  headerBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.cream,
  },
  headerBadgeText: { color: colors.white, fontSize: 10, fontWeight: '800' },

  welcome: { paddingHorizontal: GUTTER, marginTop: spacing.xl, gap: 4 },
  greeting: { fontSize: 16, fontWeight: '600', color: colors.inkSoft },

  impact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    marginHorizontal: GUTTER,
    marginTop: spacing.lg,
    padding: spacing.md,
    paddingLeft: spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: radius.lg,
    ...shadow.card,
  },
  jarValue: { fontSize: 22, fontWeight: '800', color: colors.sage700, letterSpacing: -0.3 },
  jarStats: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  impactValue: { fontSize: 18, fontWeight: '800', color: colors.sage700 },
  impactLabel: { fontSize: 12, fontWeight: '500', color: colors.inkMuted, marginTop: 2 },
  impactDivider: { width: 1, height: 28, backgroundColor: colors.border },

  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: GUTTER,
    marginTop: spacing.lg,
  },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.sage100,
  },
  searchInput: { flex: 1, fontSize: 16, color: colors.ink, height: '100%' },
  filterBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.sage100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.honey,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.cream,
  },
  filterBadgeText: { fontSize: 10, fontWeight: '800', color: colors.white },

  chips: { gap: spacing.sm, paddingHorizontal: GUTTER, paddingVertical: spacing.lg },

  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: GUTTER,
    marginTop: -spacing.xs,
    marginBottom: spacing.sm,
  },
  activeText: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.inkSoft },
  clear: { fontSize: 14, fontWeight: '700', color: colors.terracotta },
});
