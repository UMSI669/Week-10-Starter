/** Mock data for the AI Recipes tab. Ingredients are matched against rescued listings by keyword. */
import { FoodListing } from '@/types/food';

export type IngredientSection = 'Vegetables' | 'Fruit' | 'Grains & bread' | 'Dairy & eggs' | 'Spices & herbs';

/** Display order of the sections on the Recipes screen. */
export const INGREDIENT_SECTIONS: IngredientSection[] = [
  'Vegetables',
  'Fruit',
  'Grains & bread',
  'Dairy & eggs',
  'Spices & herbs',
];

export interface Ingredient {
  id: string;
  label: string;
  emoji: string;
  section: IngredientSection;
  /** Word starts in a listing's title or description that count as this ingredient. Empty = kitchen staple. */
  keywords: string[];
}

export const INGREDIENTS: Ingredient[] = [
  // Vegetables
  { id: 'tomato', label: 'Tomatoes', emoji: '🍅', section: 'Vegetables', keywords: ['tomato'] },
  { id: 'pepper', label: 'Bell peppers', emoji: '🫑', section: 'Vegetables', keywords: ['pepper'] },
  { id: 'zucchini', label: 'Zucchini', emoji: '🥒', section: 'Vegetables', keywords: ['zucchini'] },
  { id: 'greens', label: 'Leafy greens', emoji: '🥬', section: 'Vegetables', keywords: ['leafy green', 'spinach', 'kale'] },
  { id: 'green-beans', label: 'Green beans', emoji: '🫛', section: 'Vegetables', keywords: ['green bean'] },
  { id: 'onion', label: 'Onion', emoji: '🧅', section: 'Vegetables', keywords: [] },
  { id: 'garlic', label: 'Garlic', emoji: '🧄', section: 'Vegetables', keywords: [] },
  // Fruit
  { id: 'apple', label: 'Apples', emoji: '🍎', section: 'Fruit', keywords: ['apple'] },
  { id: 'citrus', label: 'Citrus', emoji: '🍋', section: 'Fruit', keywords: ['citrus', 'orange'] },
  { id: 'avocado', label: 'Avocado', emoji: '🥑', section: 'Fruit', keywords: ['avocado'] },
  { id: 'grapes', label: 'Grapes', emoji: '🍇', section: 'Fruit', keywords: ['grape'] },
  // Grains & bread
  { id: 'bread', label: 'Bread', emoji: '🍞', section: 'Grains & bread', keywords: ['sourdough', 'bread', 'croissant'] },
  { id: 'pasta', label: 'Pasta', emoji: '🍝', section: 'Grains & bread', keywords: ['penne', 'pasta'] },
  { id: 'rice', label: 'Rice', emoji: '🍚', section: 'Grains & bread', keywords: ['rice'] },
  { id: 'quinoa', label: 'Quinoa', emoji: '🌾', section: 'Grains & bread', keywords: ['quinoa'] },
  { id: 'dough', label: 'Pizza dough', emoji: '🍕', section: 'Grains & bread', keywords: ['dough'] },
  // Dairy & eggs
  { id: 'eggs', label: 'Eggs', emoji: '🥚', section: 'Dairy & eggs', keywords: ['egg'] },
  { id: 'milk', label: 'Milk', emoji: '🥛', section: 'Dairy & eggs', keywords: ['milk'] },
  { id: 'cheese', label: 'Cheese', emoji: '🧀', section: 'Dairy & eggs', keywords: [] },
  { id: 'butter', label: 'Butter', emoji: '🧈', section: 'Dairy & eggs', keywords: [] },
  // Spices & herbs (kitchen staples — not shared on PantryShare, so no "find nearby")
  { id: 'basil', label: 'Basil', emoji: '🌿', section: 'Spices & herbs', keywords: [] },
  { id: 'oregano', label: 'Oregano', emoji: '🍃', section: 'Spices & herbs', keywords: [] },
  { id: 'chili-flakes', label: 'Chili flakes', emoji: '🌶️', section: 'Spices & herbs', keywords: [] },
  { id: 'paprika', label: 'Paprika', emoji: '🔴', section: 'Spices & herbs', keywords: [] },
  { id: 'cumin', label: 'Cumin', emoji: '🟤', section: 'Spices & herbs', keywords: [] },
  { id: 'cinnamon', label: 'Cinnamon', emoji: '🪵', section: 'Spices & herbs', keywords: [] },
  { id: 'ginger', label: 'Ginger', emoji: '🫚', section: 'Spices & herbs', keywords: [] },
];

/** How an ingredient is measured on the Recipes screen: its unit, starting amount, and −/+ step. */
export interface AmountSpec {
  unit: string;
  start: number;
  step: number;
}

const DEFAULT_AMOUNT: AmountSpec = { unit: 'whole', start: 1, step: 1 };
const TSP: AmountSpec = { unit: 'tsp', start: 1, step: 0.5 };

const AMOUNTS: Record<string, AmountSpec> = {
  tomato: { unit: 'whole', start: 2, step: 1 },
  greens: { unit: 'cups', start: 2, step: 1 },
  'green-beans': { unit: 'cups', start: 1, step: 0.5 },
  garlic: { unit: 'cloves', start: 3, step: 1 },
  apple: { unit: 'whole', start: 2, step: 1 },
  grapes: { unit: 'cups', start: 1, step: 0.5 },
  bread: { unit: 'slices', start: 4, step: 1 },
  pasta: { unit: 'cups', start: 2, step: 0.5 },
  rice: { unit: 'cups', start: 1, step: 0.5 },
  quinoa: { unit: 'cups', start: 1, step: 0.5 },
  dough: { unit: 'balls', start: 1, step: 1 },
  eggs: { unit: 'whole', start: 4, step: 1 },
  milk: { unit: 'cups', start: 2, step: 0.5 },
  cheese: { unit: 'cups', start: 1, step: 0.5 },
  butter: { unit: 'tbsp', start: 4, step: 1 },
  basil: TSP,
  oregano: TSP,
  'chili-flakes': TSP,
  paprika: TSP,
  cumin: TSP,
  cinnamon: TSP,
  ginger: TSP,
};

/** Largest amount the −/+ counter allows. */
export const MAX_AMOUNT = 24;

export function amountSpec(id: string): AmountSpec {
  return AMOUNTS[id] ?? DEFAULT_AMOUNT;
}

/** "3 cloves", "1 clove", "1.5 cups", "2 whole". */
export function formatAmount(id: string, n: number) {
  const { unit } = amountSpec(id);
  const label = n === 1 && unit.endsWith('s') ? unit.slice(0, -1) : unit;
  return `${Number.isInteger(n) ? n : n.toFixed(1)} ${label}`;
}

export interface Recipe {
  id: string;
  title: string;
  emoji: string;
  minutes: number;
  /** How many people it feeds (AI recipes; built-in ones may omit it). */
  servings?: number;
  ingredients: string[];
  steps: string[];
}

export const RECIPES: Recipe[] = [
  {
    id: 'french-toast',
    title: 'Day-Old French Toast',
    emoji: '🍞',
    minutes: 15,
    ingredients: ['bread', 'eggs', 'milk', 'butter'],
    steps: ['Whisk eggs and milk.', 'Soak bread slices for 20 seconds each.', 'Fry in butter until golden.'],
  },
  {
    id: 'fried-rice',
    title: 'Veggie Fried Rice',
    emoji: '🍚',
    minutes: 20,
    ingredients: ['rice', 'eggs', 'pepper', 'green-beans', 'garlic', 'onion'],
    steps: ['Sauté onion and garlic.', 'Add chopped peppers and green beans, then rice.', 'Push aside, scramble eggs, toss together.'],
  },
  {
    id: 'frittata',
    title: 'Garden Frittata',
    emoji: '🍳',
    minutes: 25,
    ingredients: ['eggs', 'zucchini', 'greens', 'cheese', 'onion'],
    steps: ['Soften onion and sliced zucchini, then wilt in the greens.', 'Pour in beaten eggs, top with cheese.', 'Bake at 375°F for 12 minutes.'],
  },
  {
    id: 'baked-penne',
    title: 'Cheesy Baked Penne',
    emoji: '🍝',
    minutes: 30,
    ingredients: ['pasta', 'cheese', 'garlic', 'tomato'],
    steps: ['Warm the pasta with garlic and chopped tomatoes.', 'Top with cheese.', 'Bake until bubbly.'],
  },
  {
    id: 'bread-pudding',
    title: 'Apple Bread Pudding',
    emoji: '🍮',
    minutes: 45,
    ingredients: ['bread', 'eggs', 'milk', 'apple', 'butter'],
    steps: ['Cube bread and apples.', 'Pour over whisked eggs and milk.', 'Dot with butter, bake 35 minutes.'],
  },
  {
    id: 'smoothie',
    title: 'Rescue Smoothie',
    emoji: '🥤',
    minutes: 5,
    ingredients: ['avocado', 'apple', 'milk'],
    steps: ['Scoop the avocado and chop the apple.', 'Blend with milk until smooth.'],
  },
  {
    id: 'flatbread',
    title: 'Garlic Veggie Flatbread',
    emoji: '🍕',
    minutes: 20,
    ingredients: ['dough', 'cheese', 'garlic', 'tomato', 'pepper', 'oregano'],
    steps: ['Stretch the dough thin.', 'Top with garlic, tomatoes, peppers, and cheese.', 'Sprinkle with oregano and bake at 475°F for 10 minutes.'],
  },
  {
    id: 'rice-pudding',
    title: 'Cinnamon Rice Pudding',
    emoji: '🍨',
    minutes: 35,
    ingredients: ['rice', 'milk', 'apple', 'cinnamon'],
    steps: ['Simmer rice in milk with cinnamon, stirring often.', 'Sweeten to taste.', 'Serve topped with diced apple.'],
  },
];

/** Ingredient ids found in a set of listings, by keywords at the start of a word in the title or description. */
export function ingredientsIn(listings: FoodListing[]) {
  const found = new Set<string>();
  for (const l of listings) {
    const text = `${l.title} ${l.description}`.toLowerCase();
    for (const ing of INGREDIENTS) {
      if (ing.keywords.some((k) => new RegExp(`\\b${k}`).test(text))) found.add(ing.id);
    }
  }
  return found;
}

export function ingredientById(id: string) {
  return INGREDIENTS.find((i) => i.id === id);
}
