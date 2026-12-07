import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DecorativeBackdrop } from '@/components/skia/DecorativeBackdrop';
import { ProgressRing } from '@/components/skia/ProgressRing';
import { ShimmerCard } from '@/components/skia/Shimmer';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { colors, radius, shadow, spacing, type } from '@/constants/theme';
import { usePantry } from '@/context/PantryContext';
import {
  amountSpec,
  formatAmount,
  ingredientById,
  ingredientsIn,
  MAX_AMOUNT,
  INGREDIENT_SECTIONS,
  IngredientSection,
  INGREDIENTS,
  Recipe,
  RECIPES,
} from '@/data/mockRecipes';

type Mode = 'now' | 'plan';
/** Where the shown recipes came from: the AI, or the built-in list when the AI isn't reachable. */
type Source = 'ai' | 'saved';
/** The choices sent to the AI when "Find recipes" was tapped. */
interface Query {
  key: string;
  ids: string[];
  amounts: Record<string, number>;
  mode: Mode;
}

/** Staples most kitchens already have. */
const PANTRY_DEFAULTS = ['butter', 'garlic', 'onion'];

function matchFor(recipe: Recipe, have: Set<string>) {
  const missing = recipe.ingredients.filter((i) => !have.has(i));
  return { score: (recipe.ingredients.length - missing.length) / recipe.ingredients.length, missing };
}

export default function RecipesScreen() {
  const insets = useSafeAreaInsets();
  const { listings, favorites, reservations } = usePantry();

  // Ingredients from food you've reserved or favorited.
  const rescued = useMemo(() => {
    const ids = new Set([...favorites, ...reservations.filter((r) => r.status !== 'canceled').map((r) => r.listingId)]);
    return ingredientsIn(listings.filter((l) => ids.has(l.id)));
  }, [listings, favorites, reservations]);

  const [have, setHave] = useState<Set<string>>(() => new Set([...rescued, ...PANTRY_DEFAULTS]));
  const [mode, setMode] = useState<Mode>('now');
  const [openId, setOpenId] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);

  // Newly rescued ingredients get added automatically.
  useEffect(() => {
    setHave((h) => {
      const next = new Set(h);
      rescued.forEach((id) => next.add(id));
      return next.size === h.size ? h : next;
    });
  }, [rescued]);

  // How much of each ingredient the user has. Unset = the ingredient's starting amount.
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const amountOf = (id: string) => amounts[id] ?? amountSpec(id).start; // for the −/+ counters
  const changeAmount = (id: string, dir: 1 | -1) => {
    const { step } = amountSpec(id);
    const next = Math.min(MAX_AMOUNT, Math.max(step, amountOf(id) + dir * step));
    setAmounts((a) => ({ ...a, [id]: next }));
  };

  // The AI is only asked when the user taps "Find recipes" — never on each ingredient tap.
  // `query` is a snapshot of the choices at that moment; changing anything afterward marks results as stale.
  const currentIds = useMemo(() => [...have].sort(), [have]);
  const currentAmounts = useMemo(
    () => Object.fromEntries(currentIds.map((id) => [id, amounts[id] ?? amountSpec(id).start])),
    [currentIds, amounts],
  );
  const currentKey = `${mode}:${currentIds.map((id) => `${id}=${currentAmounts[id]}`).join(',')}`;
  const [query, setQuery] = useState<Query | null>(null);
  const stale = query !== null && query.key !== currentKey;
  const findRecipes = () =>
    setQuery({ key: currentKey, ids: currentIds, amounts: currentAmounts, mode });

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [source, setSource] = useState<Source>('ai');
  const cache = useRef(new Map<string, Recipe[]>());
  useEffect(() => {
    if (!query) return;
    // Same choices as before? Reuse the answer — no new request, no cost.
    const cached = cache.current.get(query.key);
    if (cached) {
      setRecipes(cached);
      setSource('ai');
      setThinking(false);
      return;
    }
    setThinking(true);
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch('/api/recipes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ have: query.ids, amounts: query.amounts, mode: query.mode }),
          signal: controller.signal,
        });
        const data = (await res.json()) as { recipes?: Recipe[] };
        if (!res.ok || !data.recipes?.length) throw new Error(`status ${res.status}`);
        cache.current.set(query.key, data.recipes);
        setRecipes(data.recipes);
        setSource('ai');
      } catch {
        if (controller.signal.aborted) return;
        setRecipes(RECIPES);
        setSource('saved');
      }
      setThinking(false);
    })();
    return () => controller.abort();
  }, [query]);

  // Ingredient sections the user has folded closed. All start closed to keep the page short.
  const [closed, setClosed] = useState<Set<IngredientSection>>(() => new Set(INGREDIENT_SECTIONS));
  const toggleSection = (s: IngredientSection) =>
    setClosed((c) => {
      const next = new Set(c);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });

  const toggle = (id: string) =>
    setHave((h) => {
      const next = new Set(h);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const ideas = useMemo(() => {
    const scored = recipes.map((r) => ({ recipe: r, ...matchFor(r, have) })).sort((a, b) => b.score - a.score);
    const shownMode = query?.mode ?? mode;
    return shownMode === 'now' ? scored.filter((s) => s.missing.length === 0 || s.score >= 0.75) : scored;
  }, [recipes, have, mode, query]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: insets.top + spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.lg }}
      showsVerticalScrollIndicator={false}>
      <DecorativeBackdrop height={insets.top + 220} />

      <View style={styles.pad}>
        <View style={styles.titleRow}>
          <View style={styles.titleBadge}>
            <Icon name="sparkles" size={20} color={colors.honey} />
          </View>
          <Text style={type.display}>AI Recipes</Text>
        </View>
        <Text style={[type.body, { color: colors.inkSoft, marginTop: spacing.sm }]}>
          Turn rescued ingredients into a meal tonight.
        </Text>
      </View>

      {/* Ingredients */}
      <View style={[styles.pad, { gap: spacing.md }]}>
        <View style={styles.ingHeader}>
          <Icon name="groceries" size={18} color={colors.sage700} />
          <Text style={styles.ingHeaderText}>Your ingredients</Text>
          {have.size > 0 && (
            <View style={styles.countPill}>
              <Text style={styles.countPillText}>{have.size}</Text>
            </View>
          )}
          <View
            style={styles.hintIcon}
            accessible
            accessibilityLabel="Tap an ingredient to add or remove it">
            <Icon name="tap" size={16} color={colors.sage600} />
          </View>
        </View>
        {INGREDIENT_SECTIONS.map((section) => {
          const items = INGREDIENTS.filter((i) => i.section === section);
          const pickedItems = items.filter((i) => have.has(i.id));
          const picked = pickedItems.length;
          const isOpen = !closed.has(section);
          return (
            <View key={section} style={styles.section}>
              <Pressable
                onPress={() => toggleSection(section)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                accessibilityLabel={`${section}, ${picked} selected`}
                hitSlop={8}
                style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>{section}</Text>
                {/* When closed, preview what's picked so selections stay visible. */}
                {!isOpen && picked > 0 && (
                  <Text style={styles.sectionPreview} numberOfLines={1}>
                    {pickedItems.map((i) => i.emoji).join(' ')}
                  </Text>
                )}
                <View style={styles.sectionMeta}>
                  {picked > 0 && <Text style={type.caption}>{picked} selected</Text>}
                  <Icon
                    name="chevronRight"
                    size={12}
                    color={colors.inkMuted}
                    style={{ transform: [{ rotate: isOpen ? '90deg' : '0deg' }] }}
                  />
                </View>
              </Pressable>
              {isOpen && <View style={styles.wrap}>
                {items.map((ing) => (
                  <Pressable
                    key={ing.id}
                    onPress={() => toggle(ing.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: have.has(ing.id) }}
                    style={[styles.ing, have.has(ing.id) && styles.ingOn]}>
                    <Text style={{ fontSize: 16 }}>{ing.emoji}</Text>
                    <Text style={[styles.ingText, have.has(ing.id) && { color: colors.white }]}>{ing.label}</Text>
                    {rescued.has(ing.id) && <View style={styles.rescuedDot} accessibilityLabel="rescued" />}
                  </Pressable>
                ))}
              </View>}
              {isOpen && picked > 0 && (
                <View style={styles.amounts}>
                  <Text style={type.caption}>How much do you have?</Text>
                  {pickedItems.map((ing) => {
                    const n = amountOf(ing.id);
                    const { step } = amountSpec(ing.id);
                    return (
                      <View key={ing.id} style={styles.amountRow}>
                        <Text style={styles.amountLabel} numberOfLines={1}>
                          {ing.emoji} {ing.label}
                        </Text>
                        <Pressable
                          onPress={() => changeAmount(ing.id, -1)}
                          disabled={n <= step}
                          accessibilityRole="button"
                          accessibilityLabel={`Less ${ing.label}`}
                          hitSlop={6}
                          style={[styles.stepBtn, n <= step && { opacity: 0.35 }]}>
                          <Text style={styles.stepBtnText}>−</Text>
                        </Pressable>
                        <Text style={styles.amountValue} accessibilityLiveRegion="polite">
                          {formatAmount(ing.id, n)}
                        </Text>
                        <Pressable
                          onPress={() => changeAmount(ing.id, 1)}
                          disabled={n >= MAX_AMOUNT}
                          accessibilityRole="button"
                          accessibilityLabel={`More ${ing.label}`}
                          hitSlop={6}
                          style={[styles.stepBtn, n >= MAX_AMOUNT && { opacity: 0.35 }]}>
                          <Text style={styles.stepBtnText}>+</Text>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })}
        <View style={styles.legendRow}>
          <View style={styles.rescuedDot} />
          <Text style={type.caption}>From food you reserved or saved</Text>
        </View>
      </View>

      {/* Mode */}
      <View style={[styles.pad, styles.wrap]}>
        <Chip label="Cook now" icon="clock" selected={mode === 'now'} onPress={() => setMode('now')} />
        <Chip label="Plan a meal" icon="calendar" selected={mode === 'plan'} onPress={() => setMode('plan')} />
      </View>

      {/* Ask the AI — only when the user is done choosing */}
      <View style={styles.pad}>
        <Button
          label={thinking ? 'Finding recipes…' : query === null ? 'Find recipes' : stale ? 'Update recipes' : 'Recipes are up to date'}
          icon="sparkles"
          size="lg"
          variant={query !== null && !stale ? 'secondary' : 'primary'}
          disabled={thinking || have.size === 0 || (query !== null && !stale)}
          onPress={findRecipes}
        />
        {have.size === 0 && (
          <Text style={[type.caption, styles.buttonHint]}>Pick at least one ingredient first.</Text>
        )}
      </View>

      {/* Ideas */}
      <View style={[styles.pad, { gap: spacing.md }]}>
        {!thinking && query !== null && (
          <Text style={[type.caption, source === 'saved' && { color: colors.terracotta }]}>
            {source === 'ai' ? '✨ Ideas generated by AI' : 'AI is unavailable right now — showing saved recipes'}
          </Text>
        )}
        {!thinking && stale && (
          <View style={styles.staleNote}>
            <Icon name="refresh" size={14} color="#8A5A12" />
            <Text style={styles.staleText}>You changed your ingredients. Tap “Update recipes” for new ideas.</Text>
          </View>
        )}
        {query === null && !thinking ? (
          <View style={[styles.card, styles.startCard]}>
            <Icon name="meals" size={28} color={colors.sage600} />
            <Text style={type.heading}>What’s in your kitchen?</Text>
            <Text style={[type.body, { color: colors.inkSoft, textAlign: 'center' }]}>
              Open the sections above, pick your ingredients and amounts, then tap “Find recipes”.
            </Text>
          </View>
        ) : thinking ? (
          <>
            <Text style={type.caption}>Asking the AI for recipes…</Text>
            <ShimmerCard />
            <ShimmerCard />
            <ShimmerCard />
          </>
        ) : ideas.length === 0 ? (
          <View style={styles.card}>
            <Text style={type.heading}>Nothing ready to cook yet</Text>
            <Text style={[type.body, { color: colors.inkSoft }]}>
              Add a few more ingredients, or switch to “Plan a meal” to see what you’re missing.
            </Text>
          </View>
        ) : (
          ideas.map(({ recipe, score, missing }) => {
            const open = openId === recipe.id;
            const pct = Math.round(score * 100);
            return (
              <Pressable
                key={recipe.id}
                onPress={() => setOpenId(open ? null : recipe.id)}
                accessibilityRole="button"
                accessibilityLabel={`${recipe.title}, ${pct} percent match`}
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}>
                <View style={styles.recipeTop}>
                  <ProgressRing
                    progress={score}
                    size={64}
                    strokeWidth={7}
                    gradient={score === 1 ? [colors.sage300, colors.sage600] : [colors.honey, colors.terracotta]}
                    trackColor={score === 1 ? colors.sage50 : colors.honeySoft}>
                    <Text style={{ fontSize: 22 }}>{recipe.emoji}</Text>
                  </ProgressRing>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={type.heading}>{recipe.title}</Text>
                    <Text style={type.caption}>
                      {pct}% match · {recipe.minutes} min{recipe.servings ? ` · serves ${recipe.servings}` : ''}
                    </Text>
                    <Text style={[type.caption, { color: missing.length ? colors.terracotta : colors.sage600 }]}>
                      {missing.length ? `Missing ${missing.length}` : 'You have everything'}
                    </Text>
                  </View>
                  <Icon name="chevronRight" size={14} color={colors.inkMuted} style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }} />
                </View>

                {open && (
                  <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
                    {missing.length > 0 && (
                      <View style={styles.wrap}>
                        {missing.map((id) => {
                          const ing = ingredientById(id);
                          if (!ing) return null;
                          return (
                            <Pressable
                              key={id}
                              // Pantry staples can't be found on PantryShare; everything else opens Discover search.
                              disabled={ing.keywords.length === 0}
                              onPress={() => router.push({ pathname: '/', params: { q: ing.keywords[0] } })}
                              style={styles.missing}>
                              <Text style={styles.missingText}>
                                {ing.emoji} {ing.label}
                                {ing.keywords.length ? ' · find nearby' : ''}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    )}
                    {recipe.steps.map((s, i) => (
                      <View key={i} style={styles.step}>
                        <Text style={styles.stepNum}>{i + 1}</Text>
                        <Text style={[type.body, { flex: 1 }]}>{s}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </Pressable>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  pad: { paddingHorizontal: spacing.lg },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  buttonHint: { textAlign: 'center', marginTop: spacing.sm },
  staleNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.honeySoft,
  },
  staleText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#8A5A12' },
  startCard: { alignItems: 'center', paddingVertical: spacing.xl },
  titleBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.honeySoft,
  },
  ingHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  ingHeaderText: { fontSize: 16, fontWeight: '800', color: colors.ink },
  countPill: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.sage700,
  },
  countPillText: { fontSize: 12, fontWeight: '800', color: colors.white },
  hintIcon: {
    marginLeft: 'auto',
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.sage50,
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  section: {
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    ...shadow.card,
  },
  sectionHead: { flexDirection: 'row', alignItems: 'center' },
  sectionMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginLeft: 'auto' },
  sectionPreview: { flexShrink: 1, marginLeft: spacing.sm, fontSize: 14 },
  amounts: { gap: 6, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.sage50 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  amountLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.ink },
  amountValue: { minWidth: 72, textAlign: 'center', fontSize: 14, fontWeight: '700', color: colors.sage700 },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.sage50,
  },
  stepBtnText: { fontSize: 18, fontWeight: '800', color: colors.sage700, lineHeight: 20 },
  sectionTitle: { fontSize: 13, fontWeight: '800', letterSpacing: 0.4, color: colors.sage700, textTransform: 'uppercase' },
  ing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.sage100,
  },
  ingOn: { backgroundColor: colors.sage700, borderColor: colors.sage700 },
  ingText: { fontSize: 14, fontWeight: '600', color: colors.sage700 },
  rescuedDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.honey },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  card: {
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    ...shadow.card,
  },
  recipeTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  missing: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.terracottaSoft,
  },
  missingText: { fontSize: 13, fontWeight: '700', color: '#9A4128' },
  step: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    overflow: 'hidden',
    textAlign: 'center',
    lineHeight: 22,
    fontSize: 12,
    fontWeight: '800',
    color: colors.white,
    backgroundColor: colors.sage600,
  },
});
