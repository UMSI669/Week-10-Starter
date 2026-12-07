/**
 * POST /api/recipes — asks an AI model (via OpenRouter) for recipe ideas.
 *
 * Runs on the server only: OPENROUTER_API_KEY is read here and never sent to the app.
 * Body: { have: string[] (ingredient ids), mode: 'now' | 'plan' }
 * Returns: { recipes: Recipe[] }
 */
import { formatAmount, INGREDIENTS, MAX_AMOUNT, Recipe } from '@/data/mockRecipes';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'anthropic/claude-haiku-5.5';
const KNOWN_IDS = INGREDIENTS.map((i) => i.id);

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['recipes'],
  properties: {
    recipes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'emoji', 'minutes', 'servings', 'ingredients', 'steps'],
        properties: {
          title: { type: 'string' },
          emoji: { type: 'string' },
          minutes: { type: 'integer' },
          servings: { type: 'integer' },
          ingredients: { type: 'array', items: { type: 'string', enum: KNOWN_IDS } },
          steps: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
};

function buildPrompt(have: string[], amounts: Record<string, number>, mode: 'now' | 'plan') {
  const list = INGREDIENTS.map((i) => `${i.id} (${i.label})`).join(', ');
  const owned = have
    .map((id) => {
      const label = INGREDIENTS.find((i) => i.id === id)?.label ?? id;
      return amounts[id] ? `${label} (${formatAmount(id, amounts[id])})` : label;
    })
    .join(', ');
  const rule =
    mode === 'now'
      ? 'Every recipe must be cookable right now using ONLY the ingredients the user has.'
      : 'Recipes may use up to 2 ingredients the user does not have yet, so they can plan a shopping trip.';
  return [
    'You help people cook with rescued surplus food so it does not go to waste.',
    `The user has: ${owned}.`,
    `Known ingredient ids: ${list}.`,
    rule,
    'Assume only water, salt, black pepper, cooking oil and sugar are always available; do not list them.',
    'Any other spice or herb must come from the known ingredient ids and be listed in the recipe ingredients.',
    'Respect the amounts: a recipe must not use more of an ingredient than the user has.',
    'Size each recipe to what the amounts allow and say how many people it serves.',
    'Suggest 4 to 6 simple home recipes. For each: a short title, one food emoji, total minutes, servings,',
    'the ingredient ids it needs (only from the known list), and 2 to 5 short steps that state the amounts used.',
  ].join('\n');
}

/** Keep only well-formed recipes so a bad model answer can't break the screen. */
function clean(raw: unknown): Recipe[] {
  const list = (raw as { recipes?: unknown })?.recipes;
  if (!Array.isArray(list)) return [];
  const out: Recipe[] = [];
  list.slice(0, 6).forEach((r: any, i) => {
    const title = typeof r?.title === 'string' ? r.title.trim().slice(0, 60) : '';
    const ingredients: string[] = Array.isArray(r?.ingredients)
      ? [...new Set<string>(r.ingredients.filter((id: unknown) => typeof id === 'string' && KNOWN_IDS.includes(id)))]
      : [];
    const steps: string[] = Array.isArray(r?.steps)
      ? r.steps.filter((s: unknown) => typeof s === 'string' && s.trim()).slice(0, 6).map((s: string) => s.trim().slice(0, 200))
      : [];
    if (!title || ingredients.length === 0 || steps.length === 0) return;
    const minutes = Math.min(240, Math.max(1, Math.round(Number(r?.minutes) || 20)));
    const emoji = typeof r?.emoji === 'string' && r.emoji.trim() ? [...r.emoji.trim()].slice(0, 2).join('') : '🍽️';
    const servings = Math.min(12, Math.max(1, Math.round(Number(r?.servings) || 2)));
    out.push({
      id: `ai-${i}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      title,
      emoji,
      minutes,
      servings,
      ingredients,
      steps,
    });
  });
  return out;
}

export async function POST(request: Request) {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) return Response.json({ error: 'not_configured' }, { status: 503 });

  let body: { have?: unknown; amounts?: unknown; mode?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'bad_request' }, { status: 400 });
  }
  const have = Array.isArray(body.have)
    ? [...new Set(body.have.filter((id): id is string => typeof id === 'string' && KNOWN_IDS.includes(id)))]
    : [];
  const mode = body.mode === 'plan' ? 'plan' : 'now';
  if (have.length === 0) return Response.json({ recipes: [] });

  // Only accept sensible numbers for ingredients the user actually has.
  const rawAmounts = (body.amounts && typeof body.amounts === 'object' ? body.amounts : {}) as Record<string, unknown>;
  const amounts: Record<string, number> = {};
  for (const id of have) {
    const n = Number(rawAmounts[id]);
    if (Number.isFinite(n) && n > 0 && n <= MAX_AMOUNT) amounts[id] = n;
  }

  try {
    const res = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'X-OpenRouter-Title': 'PantryShare',
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL,
        messages: [{ role: 'user', content: buildPrompt(have, amounts, mode) }],
        response_format: { type: 'json_schema', json_schema: { name: 'recipes', strict: true, schema: SCHEMA } },
        max_tokens: 3000,
        temperature: 0.7,
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) {
      // Log the status only — never the key or the full upstream response.
      console.warn(`[api/recipes] OpenRouter responded ${res.status}`);
      return Response.json({ error: 'upstream', status: res.status }, { status: 502 });
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    const recipes = clean(typeof content === 'string' ? JSON.parse(content) : content);
    if (recipes.length === 0) {
      const finish = data?.choices?.[0]?.finish_reason ?? 'unknown';
      console.warn(`[api/recipes] AI answered but no usable recipes (finish_reason: ${finish})`);
    }
    return Response.json({ recipes });
  } catch (e) {
    // SyntaxError here usually means the AI's answer was cut off before the JSON finished.
    console.warn('[api/recipes] request failed:', e instanceof Error ? e.name : 'unknown');
    return Response.json({ error: 'failed' }, { status: 502 });
  }
}
