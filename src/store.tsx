import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { buildSeed } from './seed';
import { AppData } from './types';

const KEY = 'mealplanner:v1';

interface Store {
  data: AppData;
  update: (fn: (d: AppData) => void) => void;
  replace: (d: AppData) => void;
}

const Ctx = createContext<Store | null>(null);

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('Store missing');
  return s;
}

export function isAppData(x: unknown): x is AppData {
  const d = x as AppData;
  return !!d && d.version === 1 && Array.isArray(d.dishes) && Array.isArray(d.cuisines) && Array.isArray(d.combos) &&
    !!d.templates && !!d.plan && Array.isArray(d.subs);
}

export function StoreProvider({ children, onReady }: { children: React.ReactNode; onReady: () => void }) {
  const [data, setData] = useState<AppData | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      let d: AppData | null = null;
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (isAppData(parsed)) d = parsed;
        }
      } catch {}
      if (!d) {
        d = buildSeed();
        AsyncStorage.setItem(KEY, JSON.stringify(d)).catch(() => {});
      }
      d.recipes = d.recipes ?? [];
      d.groceries = d.groceries ?? [];
      setData(d);
      onReady();
    })();
  }, []);

  const persist = useCallback((d: AppData) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(d)).catch(() => {});
    }, 300);
  }, []);

  const update = useCallback((fn: (d: AppData) => void) => {
    setData((prev) => {
      if (!prev) return prev;
      const next: AppData = JSON.parse(JSON.stringify(prev));
      fn(next);
      persist(next);
      return next;
    });
  }, [persist]);

  const replace = useCallback((d: AppData) => {
    setData(d);
    persist(d);
  }, [persist]);

  if (!data) return null;
  return <Ctx.Provider value={{ data, update, replace }}>{children}</Ctx.Provider>;
}

export const uid = (p: string) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
