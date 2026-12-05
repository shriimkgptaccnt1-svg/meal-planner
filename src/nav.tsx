import React, { createContext, useContext } from 'react';
import { Kind, MealKey, PlateItem } from './types';

export type Tab = 'plan' | 'recipes' | 'groceries' | 'settings';

export type Route =
  | { name: 'week' }
  | { name: 'day'; date: string }
  | { name: 'plate'; date: string; meal: MealKey }
  | { name: 'comboEdit'; id?: string; kind?: Kind; items?: PlateItem[] }
  | { name: 'recipes' }
  | { name: 'recipe'; id: string }
  | { name: 'recipeEdit'; id?: string; dishId?: string }
  | { name: 'groceries' }
  | { name: 'settings' }
  | { name: 'templates' }
  | { name: 'combos'; kind?: Kind }
  | { name: 'cuisines'; add?: boolean }
  | { name: 'dishes' }
  | { name: 'backup' };

export interface Nav {
  tab: Tab;
  push: (r: Route) => void;
  pop: () => void;
  replace: (r: Route) => void;
  setTab: (t: Tab) => void;
}

export const NavCtx = createContext<Nav | null>(null);
export function useNav() {
  const n = useContext(NavCtx);
  if (!n) throw new Error('Nav missing');
  return n;
}

export const ROOTS: Record<Tab, Route> = {
  plan: { name: 'week' },
  recipes: { name: 'recipes' },
  groceries: { name: 'groceries' },
  settings: { name: 'settings' },
};

/** Lets a screen ask before it is left (e.g. unsaved plate). Return false to stay. */
export const LeaveGuard: { current: (() => boolean) | null } = { current: null };

export function NavProvider({ value, children }: { value: Nav; children: React.ReactNode }) {
  return <NavCtx.Provider value={value}>{children}</NavCtx.Provider>;
}
