export type MealKey = 'B' | 'S1' | 'L' | 'S2' | 'S3' | 'D';
export type Kind = 'breakfast' | 'lunch' | 'dinner' | 'snacks';
export type SnackTag = 'Fruit' | 'Chaat' | 'Drink';

export interface Cuisine { id: string; name: string; color: string; hidden?: boolean }
export interface Subcategory { id: string; name: string; custom?: boolean }
export interface TemplateSlot { subId: string; enabled: boolean; label?: string }
export interface Dish {
  id: string; name: string; subIds: string[]; cuisineIds: string[];
  healthy?: boolean; tags?: SnackTag[]; fav?: boolean;
}
export interface PlateItem { subId: string; dishId: string }
export interface PlannedMeal { items: PlateItem[] }
export interface ComboData { name: string; showFor: Kind[]; items: PlateItem[]; healthy?: boolean }
export interface Combo extends ComboData {
  id: string; preloaded?: boolean; edited?: boolean; original?: ComboData; hidden?: boolean; fav?: boolean;
}
export interface Ingredient { name: string; qty: string; have?: boolean }
export interface RecipeLink { url: string; title: string }
export interface Recipe {
  id: string; name: string; dishId?: string; cuisineId?: string; timeMins?: number; serves?: number; fav?: boolean;
  ingredients: Ingredient[]; steps: string[]; links: RecipeLink[]; notes: string;
}
export interface Grocery { id: string; name: string; done?: boolean }

export interface AppData {
  version: 1;
  cuisines: Cuisine[];
  subs: Subcategory[];
  templates: Record<Kind, TemplateSlot[]>;
  dishes: Dish[];
  plan: Record<string, Partial<Record<MealKey, PlannedMeal>>>;
  combos: Combo[];
  recipes: Recipe[];
  groceries: Grocery[];
}

export const MEALS: { key: MealKey; label: string; short: string; time: string; kind: Kind }[] = [
  { key: 'B', label: 'Breakfast', short: 'B', time: '7–9 am', kind: 'breakfast' },
  { key: 'S1', label: 'Snack 1', short: 'S1', time: '10–11 am', kind: 'snacks' },
  { key: 'L', label: 'Lunch', short: 'L', time: '12–2 pm', kind: 'lunch' },
  { key: 'S2', label: 'Snack 2', short: 'S2', time: '3–4 pm', kind: 'snacks' },
  { key: 'S3', label: 'Snack 3', short: 'S3', time: '5–6 pm', kind: 'snacks' },
  { key: 'D', label: 'Dinner', short: 'D', time: '7–9 pm', kind: 'dinner' },
];
export const KINDS: { key: Kind; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snacks', label: 'Snacks' },
];
export const mealInfo = (k: MealKey) => MEALS.find((m) => m.key === k)!;
