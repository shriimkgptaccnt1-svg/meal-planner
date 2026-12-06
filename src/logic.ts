import { AppData, Combo, Dish, Kind, MEALS, MealKey, PlateItem, TemplateSlot } from './types';

// ---------- dates ----------
const pad = (n: number) => (n < 10 ? '0' + n : '' + n);
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const todayKey = () => dateKey(new Date());
export const startOfWeek = (d: Date) => addDays(d, -((d.getDay() + 6) % 7)); // Monday
export const weekDays = (monday: Date) => Array.from({ length: 7 }, (_, i) => addDays(monday, i));
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtShort = (d: Date) => `${MONTH[d.getMonth()]} ${d.getDate()}`;
export const daysBetween = (a: string, b: string) =>
  Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86400000);

export function weekLabel(monday: Date) {
  const sun = addDays(monday, 6);
  const same = monday.getMonth() === sun.getMonth();
  return `${fmtShort(monday)} – ${same ? sun.getDate() : fmtShort(sun)}, ${sun.getFullYear()}`;
}

export function relWeek(monday: Date) {
  const diff = Math.round((monday.getTime() - startOfWeek(new Date()).getTime()) / (7 * 86400000));
  if (diff === 0) return 'This week';
  if (diff === 1) return 'Next week';
  if (diff === -1) return 'Last week';
  return diff > 0 ? `In ${diff} weeks` : `${-diff} weeks ago`;
}

// ---------- lookups ----------
export const dishMap = (data: AppData) => new Map(data.dishes.map((d) => [d.id, d]));
export const subName = (data: AppData, subId: string, kind?: Kind) => {
  if (kind) {
    const t = data.templates[kind].find((s) => s.subId === subId);
    if (t?.label) return t.label;
  }
  return data.subs.find((s) => s.id === subId)?.name ?? subId;
};
export const isPlanned = (data: AppData, day: string, meal: MealKey) => (data.plan[day]?.[meal]?.items.length ?? 0) > 0;

export function itemsText(data: AppData, items: PlateItem[]) {
  const m = dishMap(data);
  return items.map((i) => m.get(i.dishId)?.name ?? '?').join(' · ');
}

/** Template slots shown on a plate: enabled ones plus any slot that already has items. */
export function plateSlots(data: AppData, kind: Kind, items: PlateItem[]): TemplateSlot[] {
  const t = data.templates[kind];
  const out = t.filter((s) => s.enabled || items.some((i) => i.subId === s.subId));
  for (const i of items) {
    if (!out.some((s) => s.subId === i.subId)) out.push({ subId: i.subId, enabled: true });
  }
  return out;
}

export function comboCuisine(data: AppData, items: PlateItem[]): string | null {
  const m = dishMap(data);
  const ids = new Set<string>();
  for (const i of items) for (const c of m.get(i.dishId)?.cuisineIds ?? []) ids.add(c);
  if (ids.size === 0) return null;
  if (ids.size > 1) {
    // A dish tagged with several cuisines shouldn't force "Mixed" if one cuisine covers every dish.
    for (const c of ids) {
      if (items.every((i) => { const d = m.get(i.dishId); return !d || d.cuisineIds.length === 0 || d.cuisineIds.includes(c); })) return c;
    }
    return 'mixed';
  }
  return [...ids][0];
}

export function comboHealthy(data: AppData, c: Combo) {
  if (c.healthy) return true;
  const m = dishMap(data);
  return c.items.length > 0 && c.items.every((i) => m.get(i.dishId)?.healthy);
}

export function mealsLabel(kinds: Kind[]) {
  return kinds.map((k) => k[0].toUpperCase() + k.slice(1)).join(', ');
}

// ---------- history & suggestions ----------
export interface HistoryHit { dishId: string; day: string; meal: MealKey }

/** Every planned item on or before today, newest first. */
export function history(data: AppData): HistoryHit[] {
  const today = todayKey();
  const out: HistoryHit[] = [];
  const days = Object.keys(data.plan).filter((d) => d <= today).sort().reverse();
  for (const day of days) {
    const meals = [...MEALS].reverse();
    for (const m of meals) {
      for (const it of data.plan[day]?.[m.key]?.items ?? []) out.push({ dishId: it.dishId, day, meal: m.key });
    }
  }
  return out;
}

export function hadLabel(day: string, meal: MealKey) {
  const n = daysBetween(day, todayKey());
  const ml = MEALS.find((m) => m.key === meal)!.label.toLowerCase();
  if (n <= 0) return `Had today · ${ml}`;
  if (n === 1) return `Had yesterday · ${ml}`;
  return `Had ${n} days ago · ${ml}`;
}

export function recentFor(data: AppData, filter: (d: Dish) => boolean, limit = 5) {
  const m = dishMap(data);
  const seen = new Set<string>();
  const out: { dish: Dish; reason: string }[] = [];
  for (const h of history(data)) {
    if (seen.has(h.dishId)) continue;
    const d = m.get(h.dishId);
    if (!d || !filter(d)) continue;
    seen.add(h.dishId);
    out.push({ dish: d, reason: hadLabel(h.day, h.meal) });
    if (out.length >= limit) break;
  }
  return out;
}

export function lastHad(data: AppData): Map<string, string> {
  const out = new Map<string, string>();
  for (const h of history(data)) if (!out.has(h.dishId)) out.set(h.dishId, h.day);
  return out;
}

export function suggestFor(
  data: AppData, filter: (d: Dish) => boolean, plateDishIds: string[], exclude: Set<string>, limit = 4,
) {
  const m = dishMap(data);
  const out: { dish: Dish; reason: string }[] = [];
  const used = new Set(exclude);
  for (const id of plateDishIds) used.add(id);
  // 1. pairings: dishes that appeared together with something already on the plate
  if (plateDishIds.length) {
    const score = new Map<string, { n: number; partner: string }>();
    const plates: string[][] = [];
    for (const day of Object.keys(data.plan)) {
      for (const meal of Object.values(data.plan[day] ?? {})) if (meal) plates.push(meal.items.map((i) => i.dishId));
    }
    for (const c of data.combos) if (!c.hidden) plates.push(c.items.map((i) => i.dishId));
    for (const p of plates) {
      const partner = plateDishIds.find((id) => p.includes(id));
      if (!partner) continue;
      for (const id of p) {
        if (used.has(id)) continue;
        const d = m.get(id);
        if (!d || !filter(d)) continue;
        const s = score.get(id) ?? { n: 0, partner };
        s.n += 1;
        score.set(id, s);
      }
    }
    const top = [...score.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 2);
    for (const [id, s] of top) {
      out.push({ dish: m.get(id)!, reason: `Goes well with ${m.get(s.partner)?.name ?? ''}` });
      used.add(id);
    }
  }
  // 2. favourites / dishes you haven't had for a while
  const last = lastHad(data);
  const today = todayKey();
  const stale = data.dishes
    .filter((d) => filter(d) && !used.has(d.id))
    .map((d) => {
      const l = last.get(d.id);
      return { d, days: l ? daysBetween(l, today) : null };
    })
    .filter((x) => x.days !== null && x.days > 14)
    .sort((a, b) => (b.d.fav ? 1 : 0) - (a.d.fav ? 1 : 0) || (b.days ?? 0) - (a.days ?? 0));
  for (const x of stale) {
    if (out.length >= limit) break;
    const w = Math.floor((x.days ?? 0) / 7);
    out.push({ dish: x.d, reason: `Not had in ${w} week${w === 1 ? '' : 's'}` });
    used.add(x.d.id);
  }
  for (const d of data.dishes) {
    if (out.length >= limit) break;
    if (d.fav && filter(d) && !used.has(d.id) && !last.has(d.id)) {
      out.push({ dish: d, reason: 'Favourite' });
      used.add(d.id);
    }
  }
  return out;
}

export const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

export function matches(name: string, q: string) {
  return name.toLowerCase().includes(q.trim().toLowerCase());
}

/** Scales the leading number of a quantity like "250 g" or "1/2 tsp". */
export function scaleQty(qty: string, factor: number) {
  if (factor === 1) return qty;
  const m = qty.match(/^\s*(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+))?(.*)$/);
  if (!m) return qty;
  const n = m[2] ? Number(m[1]) / Number(m[2]) : Number(m[1]);
  const v = Math.round(n * factor * 100) / 100;
  return `${v}${m[3]}`;
}

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

// ---------- dishes & recipes by meal ----------
export const kindsOfDish = (data: AppData, d: Dish): Kind[] =>
  (['breakfast', 'lunch', 'dinner', 'snacks'] as Kind[]).filter((k) => data.templates[k].some((t) => d.subIds.includes(t.subId)));

export type RecipeMark = 'full' | 'video' | null;
export function recipeMark(r?: { ingredients: unknown[]; steps: unknown[]; notes: string; links: unknown[] }): RecipeMark {
  if (!r) return null;
  if (r.ingredients.length || r.steps.length || r.notes.trim()) return 'full';
  if (r.links.length) return 'video';
  return null;
}

/** Section name that tells the per-meal "General" sections apart. */
export function subLabel(data: AppData, subId: string) {
  const g: Record<string, string> = { gen_b: 'Breakfast', gen_l: 'Lunch', gen_d: 'Dinner' };
  if (g[subId]) return `General · ${g[subId]}`;
  return subName(data, subId);
}
