import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfettiBurst } from '@/components/skia/ConfettiBurst';
import { FoodPhoto } from '@/components/skia/FoodPhoto';
import { StepProgress } from '@/components/skia/StepProgress';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { colors, radius, shadow, spacing, type } from '@/constants/theme';
import { usePantry } from '@/context/PantryContext';
import { CATEGORIES, CURRENT_USER, INITIAL_LISTINGS } from '@/data/mockListings';
import { PICKUP_AREAS } from '@/data/pickupAreas';
import { FoodCategory, FoodListing } from '@/types/food';

const STEPS = ['Photo', 'Details', 'Safety', 'Pickup', 'Review'];

// No camera in this prototype — pick from sample photos instead.
const SAMPLE_PHOTOS = Array.from(new Set(INITIAL_LISTINGS.map((l) => l.image))).slice(0, 9);

const ALLERGENS = ['Wheat', 'Dairy', 'Eggs', 'Nuts', 'Soy', 'Fish'];
const STORAGE = ['Room temperature', 'Refrigerate', 'Frozen', 'Pantry'];
const DATES = ['Made today', 'Best by this week', 'Sealed / unopened'];
const AREAS = ['Near Kerrytown', 'Burns Park area', 'Old West Side', 'Downtown', 'Water Hill'];
const WINDOWS = [
  { label: 'Today · 5–7 PM', hours: 6 },
  { label: 'Tomorrow · 10 AM–1 PM', hours: 24 },
  { label: 'This weekend', hours: 60 },
];

interface Draft {
  photo: string | null;
  title: string;
  category: FoodCategory;
  quantity: string;
  allergens: string[];
  storage: string;
  dateLabel: string;
  area: string;
  window: number;
  portions: number;
}

const EMPTY: Draft = {
  photo: null,
  title: '',
  category: 'Groceries',
  quantity: '',
  allergens: [],
  storage: STORAGE[1],
  dateLabel: DATES[0],
  area: AREAS[0],
  window: 0,
  portions: 2,
};

export default function ShareScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { addListing, accountType } = usePantry();

  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [published, setPublished] = useState<FoodListing | null>(null);
  const [burst, setBurst] = useState(0);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const canContinue = useMemo(() => {
    if (step === 0) return !!draft.photo;
    if (step === 1) return draft.title.trim().length >= 3 && draft.quantity.trim().length > 0;
    return true;
  }, [step, draft]);

  const publish = () => {
    if (!draft.photo) return;
    const w = WINDOWS[draft.window];
    const listing: FoodListing = {
      id: `me-${Date.now()}`,
      title: draft.title.trim(),
      description: `Shared by you. ${draft.quantity.trim()} available.`,
      category: draft.category,
      image: draft.photo,
      donor: accountType === 'business'
        ? { ...CURRENT_USER, name: 'Your Business', type: 'business', businessKind: 'Business' }
        : CURRENT_USER,
      distanceMiles: 0.1,
      pickupArea: draft.area,
      publicCoordinate: PICKUP_AREAS[draft.area],
      quantityLabel: draft.quantity.trim(),
      portionsLeft: draft.portions,
      portionsTotal: draft.portions,
      pickupWindow: w.label,
      expiresInHours: w.hours,
      dateLabel: draft.dateLabel,
      allergens: draft.allergens,
      storage: draft.storage,
      tags: ['Just shared'],
      postedAgo: 'Just now',
    };
    addListing(listing);
    setPublished(listing);
    setBurst((b) => b + 1);
  };

  const startOver = () => {
    setDraft(EMPTY);
    setStep(0);
    setPublished(null);
  };

  const photoSize = (width - spacing.lg * 2 - spacing.sm * 2) / 3;

  // ---------- Success ----------
  if (published) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.xxl, paddingHorizontal: spacing.lg }]}>
        <View style={styles.success}>
          <ConfettiBurst trigger={burst} originY={0.18} count={36} />
          <View style={styles.successIcon}>
            <Icon name="check" size={44} color={colors.sage600} />
          </View>
          <Text style={[type.title, { textAlign: 'center' }]}>Your food is live!</Text>
          <Text style={[type.body, { textAlign: 'center', color: colors.inkSoft }]}>
            Neighbors near {published.pickupArea} can now reserve “{published.title}”. +25 PantryPoints.
          </Text>
          <Button
            label="View listing"
            size="lg"
            icon="chevronRight"
            style={{ alignSelf: 'stretch', marginTop: spacing.md }}
            onPress={() => router.push({ pathname: '/listing/[id]', params: { id: published.id } })}
          />
          <Button label="Share something else" variant="ghost" style={{ alignSelf: 'stretch' }} onPress={startOver} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <Text style={type.display}>Share food</Text>
        <StepProgress steps={STEPS} current={step} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {step === 0 && (
          <Section title="Add a photo" hint="Clear photos get reserved faster.">
            <View style={styles.photoGrid}>
              {SAMPLE_PHOTOS.map((uri) => {
                const on = draft.photo === uri;
                return (
                  <Pressable
                    key={uri}
                    onPress={() => set('photo', uri)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    style={[styles.photo, { width: photoSize, height: photoSize }, on && styles.photoOn]}>
                    <Image source={{ uri }} style={StyleSheet.absoluteFill} />
                    {on && (
                      <View style={styles.photoCheck}>
                        <Icon name="check" size={18} color={colors.white} />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </Section>
        )}

        {step === 1 && (
          <>
            <Section title="What are you sharing?">
              <TextInput
                value={draft.title}
                onChangeText={(t) => set('title', t)}
                placeholder="e.g. Fresh sourdough loaves"
                placeholderTextColor={colors.inkMuted}
                style={styles.input}
                maxLength={48}
              />
            </Section>
            <Section title="Category">
              <View style={styles.wrap}>
                {CATEGORIES.map((c) => (
                  <Chip key={c} label={c} selected={draft.category === c} onPress={() => set('category', c)} />
                ))}
              </View>
            </Section>
            <Section title="Quantity">
              <TextInput
                value={draft.quantity}
                onChangeText={(t) => set('quantity', t)}
                placeholder="e.g. 3 loaves"
                placeholderTextColor={colors.inkMuted}
                style={styles.input}
                maxLength={32}
              />
            </Section>
          </>
        )}

        {step === 2 && (
          <>
            <Section title="Allergens" hint="Select all that apply.">
              <View style={styles.wrap}>
                {ALLERGENS.map((a) => {
                  const on = draft.allergens.includes(a);
                  return (
                    <Chip
                      key={a}
                      label={a}
                      selected={on}
                      onPress={() => set('allergens', on ? draft.allergens.filter((x) => x !== a) : [...draft.allergens, a])}
                    />
                  );
                })}
              </View>
            </Section>
            <Section title="Storage">
              <View style={styles.wrap}>
                {STORAGE.map((s) => (
                  <Chip key={s} label={s} selected={draft.storage === s} onPress={() => set('storage', s)} />
                ))}
              </View>
            </Section>
            <Section title="Freshness">
              <View style={styles.wrap}>
                {DATES.map((d) => (
                  <Chip key={d} label={d} selected={draft.dateLabel === d} onPress={() => set('dateLabel', d)} />
                ))}
              </View>
            </Section>
          </>
        )}

        {step === 3 && (
          <>
            <Section title="Pickup area" hint="Neighbors only see this area — never your address.">
              <View style={styles.wrap}>
                {AREAS.map((a) => (
                  <Chip key={a} label={a} icon="location" selected={draft.area === a} onPress={() => set('area', a)} />
                ))}
              </View>
            </Section>
            <Section title="Available">
              <View style={styles.wrap}>
                {WINDOWS.map((w, i) => (
                  <Chip key={w.label} label={w.label} icon="clock" selected={draft.window === i} onPress={() => set('window', i)} />
                ))}
              </View>
            </Section>
            <Section title="How many pickups?">
              <View style={styles.stepper}>
                <StepperButton label="−" onPress={() => set('portions', Math.max(1, draft.portions - 1))} />
                <Text style={styles.stepperValue}>{draft.portions}</Text>
                <StepperButton label="+" onPress={() => set('portions', Math.min(20, draft.portions + 1))} />
              </View>
            </Section>
          </>
        )}

        {step === 4 && draft.photo && (
          <View style={styles.review}>
            <FoodPhoto
              uri={draft.photo}
              width={width - spacing.lg * 2}
              height={(width - spacing.lg * 2) * 0.6}
              soldOut={false}
              expiresInHours={WINDOWS[draft.window].hours}
            />
            <View style={{ padding: spacing.lg, gap: 6 }}>
              <Text style={type.title}>{draft.title}</Text>
              <Text style={type.caption}>
                {draft.category} · {draft.quantity} · {draft.portions} pickup{draft.portions === 1 ? '' : 's'}
              </Text>
              <ReviewRow icon="location" text={draft.area} />
              <ReviewRow icon="clock" text={WINDOWS[draft.window].label} />
              <ReviewRow icon="thermometer" text={`${draft.storage} · ${draft.dateLabel}`} />
              <ReviewRow icon="warning" text={draft.allergens.length ? draft.allergens.join(', ') : 'No common allergens'} />
            </View>
          </View>
        )}
      </ScrollView>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: spacing.md }]}>
        {step > 0 && <Button label="Back" variant="ghost" onPress={() => setStep((s) => s - 1)} style={{ flex: 1 }} />}
        {step < STEPS.length - 1 ? (
          <Button label="Continue" disabled={!canContinue} onPress={() => setStep((s) => s + 1)} style={{ flex: 2 }} />
        ) : (
          <Button label="Publish listing" icon="leaf" onPress={publish} style={{ flex: 2 }} />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <View>
        <Text style={type.heading}>{title}</Text>
        {hint && <Text style={type.caption}>{hint}</Text>}
      </View>
      {children}
    </View>
  );
}

function StepperButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.stepperBtn, pressed && { opacity: 0.7 }]}>
      <Text style={styles.stepperBtnText}>{label}</Text>
    </Pressable>
  );
}

function ReviewRow({ icon, text }: { icon: 'location' | 'clock' | 'thermometer' | 'warning'; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Icon name={icon} size={14} color={colors.sage600} />
      <Text style={[type.body, { flex: 1 }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  photo: { borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.creamDeep, borderWidth: 3, borderColor: 'transparent' },
  photoOn: { borderColor: colors.sage600 },
  photoCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.sage600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    height: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.sage100,
    fontSize: 16,
    color: colors.ink,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  stepperBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.sage100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: { fontSize: 24, fontWeight: '700', color: colors.sage700 },
  stepperValue: { fontSize: 28, fontWeight: '800', color: colors.ink, minWidth: 40, textAlign: 'center' },
  review: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden', ...shadow.card },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.cream,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  success: { alignItems: 'center', gap: spacing.md },
  successIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.sage100,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
