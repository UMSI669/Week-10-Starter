import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { colors, radius, spacing, type } from '@/constants/theme';
import { CATEGORIES, DISTANCE_OPTIONS } from '@/data/mockListings';
import { CategoryFilter } from '@/types/food';

import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Chip';
import { DEFAULT_FILTERS, DiscoverFilters } from './filters';
import { listStats } from './listStats';

export type ListEngine = 'flash' | 'flat';

interface FilterSheetProps {
  visible: boolean;
  value: DiscoverFilters;
  onApply: (f: DiscoverFilters) => void;
  onClose: () => void;
  /** Live preview of how many results the draft filters would show. */
  previewCount: (f: DiscoverFilters) => number;
  /** Which list component renders Discover — switches immediately. */
  engine: ListEngine;
  onEngineChange: (e: ListEngine) => void;
}

export function FilterSheet({
  visible,
  value,
  onApply,
  onClose,
  previewCount,
  engine,
  onEngineChange,
}: FilterSheetProps) {
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    if (visible) setDraft(value);
  }, [visible, value]);

  const set = <K extends keyof DiscoverFilters>(k: K, v: DiscoverFilters[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));

  const count = previewCount(draft);

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Filters">
      <Section title="Distance">
        <View style={styles.wrap}>
          <Chip label="Any" selected={draft.maxDistance === null} onPress={() => set('maxDistance', null)} />
          {DISTANCE_OPTIONS.map((d) => (
            <Chip
              key={d}
              label={`${d} mi`}
              selected={draft.maxDistance === d}
              onPress={() => set('maxDistance', d)}
            />
          ))}
        </View>
      </Section>

      <Section title="Category">
        <View style={styles.wrap}>
          {(['All', ...CATEGORIES] as CategoryFilter[]).map((c) => (
            <Chip key={c} label={c} selected={draft.category === c} onPress={() => set('category', c)} />
          ))}
        </View>
      </Section>

      <Section title="Shared by">
        <View style={styles.segment}>
          {(
            [
              ['all', 'Everyone'],
              ['personal', 'Neighbors'],
              ['business', 'Businesses'],
            ] as const
          ).map(([k, label]) => (
            <Pressable
              key={k}
              onPress={() => set('donorType', k)}
              style={[styles.segmentItem, draft.donorType === k && styles.segmentActive]}>
              <Text style={[styles.segmentText, draft.donorType === k && styles.segmentTextActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <Section title="Sort by">
        <View style={styles.wrap}>
          <Chip label="Nearest" icon="nearMe" selected={draft.sort === 'nearest'} onPress={() => set('sort', 'nearest')} />
          <Chip
            label="Ending soon"
            icon="clock"
            selected={draft.sort === 'endingSoon'}
            onPress={() => set('sort', 'endingSoon')}
          />
        </View>
      </Section>

      <View style={styles.switchRow}>
        <Text style={type.bodyStrong}>Favorites only</Text>
        <Switch
          value={draft.favoritesOnly}
          onValueChange={(v) => set('favoritesOnly', v)}
          trackColor={{ true: colors.sage500, false: colors.border }}
        />
      </View>

      <Section title="List performance">
        <View style={styles.segment}>
          {(
            [
              ['flash', 'FlashList'],
              ['flat', 'FlatList'],
            ] as const
          ).map(([k, label]) => (
            <Pressable
              key={k}
              onPress={() => onEngineChange(k)}
              accessibilityRole="button"
              accessibilityState={{ selected: engine === k }}
              style={[styles.segmentItem, engine === k && styles.segmentActive]}>
              <Text style={[styles.segmentText, engine === k && styles.segmentTextActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={[type.caption, { marginTop: spacing.sm }]}>
          {listStats.created} rows built · {listStats.recycled} reused while scrolling.{' '}
          {engine === 'flash'
            ? 'FlashList recycles a small pool of rows.'
            : 'FlatList builds new rows as you scroll.'}
        </Text>
      </Section>

      <View style={styles.footer}>
        <Button
          label="Reset"
          variant="ghost"
          onPress={() => setDraft({ ...DEFAULT_FILTERS })}
          style={{ flex: 1 }}
        />
        <Button
          label={count === 0 ? 'No matches' : `Show ${count} item${count === 1 ? '' : 's'}`}
          onPress={() => onApply(draft)}
          style={{ flex: 2 }}
        />
      </View>
    </BottomSheet>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: spacing.xl }}>
      <Text style={[type.label, { marginBottom: spacing.sm }]}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.creamDeep,
    borderRadius: radius.pill,
    padding: 4,
  },
  segmentItem: { flex: 1, paddingVertical: 10, borderRadius: radius.pill, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.white },
  segmentText: { fontSize: 15, fontWeight: '600', color: colors.inkSoft },
  segmentTextActive: { color: colors.sage700 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  footer: { flexDirection: 'row', gap: spacing.md },
});
