import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, useFonts } from '@expo-google-fonts/inter';
import { SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from './src/icons';
import { LeaveGuard, Nav, NavProvider, ROOTS, Route, Tab } from './src/nav';
import Day from './src/screens/Day';
import Groceries from './src/screens/Groceries';
import Plate, { ComboEdit } from './src/screens/Plate';
import Directory from './src/screens/Directory';
import DishEdit from './src/screens/DishEdit';
import { RecipeDetail } from './src/screens/Recipes';
import SettingsHome, { Backup, Combos, Cuisines, Dishes, Templates } from './src/screens/Settings';
import Week from './src/screens/Week';
import { StoreProvider } from './src/store';
import { C } from './src/theme';
import { T } from './src/ui';

SplashScreen.preventAutoHideAsync().catch(() => {});

function renderRoute(r: Route) {
  switch (r.name) {
    case 'week': return <Week />;
    case 'day': return <Day date={r.date} />;
    case 'plate': return <Plate date={r.date} meal={r.meal} />;
    case 'comboEdit': return <ComboEdit id={r.id} kind={r.kind} items={r.items} />;
    case 'recipes': return <Directory />;
    case 'recipe': return <RecipeDetail id={r.id} />;
    case 'dishEdit': return <DishEdit dishId={r.dishId} kind={r.kind} />;
    case 'groceries': return <Groceries />;
    case 'settings': return <SettingsHome />;
    case 'templates': return <Templates />;
    case 'combos': return <Combos kind={r.kind} />;
    case 'cuisines': return <Cuisines add={r.add} />;
    case 'dishes': return <Dishes />;
    case 'backup': return <Backup />;
  }
}

const TABS: { key: Tab; label: string; icon: IconName }[] = [
  { key: 'plan', label: 'Plan', icon: 'cal' },
  { key: 'recipes', label: 'Recipes', icon: 'book' },
  { key: 'groceries', label: 'Groceries', icon: 'cart' },
  { key: 'settings', label: 'Settings', icon: 'gear' },
];

// Screens that cover the tab bar (they have their own bottom action bar).
const FULL = new Set<Route['name']>(['plate', 'comboEdit', 'dishEdit']);

function TabBar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const ins = useSafeAreaInsets();
  return (
    <View style={{
      backgroundColor: C.bar, borderTopLeftRadius: 24, borderTopRightRadius: 24, flexDirection: 'row',
      paddingTop: 8, paddingHorizontal: 8, paddingBottom: Math.max(ins.bottom, 10) + 4,
    }}>
      {TABS.map((t) => {
        const on = t.key === tab;
        return (
          <Pressable key={t.key} onPress={() => onTab(t.key)} accessibilityRole="tab" accessibilityState={{ selected: on }}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, height: 52 }}>
            <Icon name={t.icon} size={22} color={on ? C.main : C.muted} />
            <T w={on ? 'semibold' : 'medium'} size={12} color={on ? C.main : C.muted}>{t.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

function Shell() {
  const [tab, setTabState] = useState<Tab>('plan');
  const [stacks, setStacks] = useState<Record<Tab, Route[]>>({
    plan: [ROOTS.plan], recipes: [ROOTS.recipes], groceries: [ROOTS.groceries], settings: [ROOTS.settings],
  });
  const state = useRef({ tab, stacks });
  state.current = { tab, stacks };

  // Each route instance gets a stable key so screens keep their state while covered.
  const keys = useRef(new WeakMap<Route, string>());
  const keyOf = (r: Route) => {
    let k = keys.current.get(r);
    if (!k) { k = Math.random().toString(36).slice(2); keys.current.set(r, k); }
    return k;
  };

  const nav: Nav = useMemo(() => ({
    tab,
    push: (r) => setStacks((s) => {
      const t = state.current.tab;
      // A route pushed from another tab (e.g. "+ Add" cuisine chip) opens in the current tab.
      return { ...s, [t]: [...s[t], r] };
    }),
    pop: () => {
      if (LeaveGuard.current && !LeaveGuard.current()) return;
      setStacks((s) => {
        const t = state.current.tab;
        return s[t].length > 1 ? { ...s, [t]: s[t].slice(0, -1) } : s;
      });
    },
    replace: (r) => setStacks((s) => {
      const t = state.current.tab;
      return { ...s, [t]: [...s[t].slice(0, -1), r] };
    }),
    setTab: (t) => setTabState(t),
  }), [tab]);

  const onTab = useCallback((t: Tab) => {
    if (LeaveGuard.current && !LeaveGuard.current()) return;
    if (t === state.current.tab) setStacks((s) => ({ ...s, [t]: [s[t][0]] })); // tap again → back to the top
    setTabState(t);
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const { tab: t, stacks: s } = state.current;
      if (s[t].length > 1) { nav.pop(); return true; }
      if (t !== 'plan') { setTabState('plan'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [nav]);

  const stack = stacks[tab];
  const top = stack[stack.length - 1];

  return (
    <NavProvider value={nav}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={{ flex: 1 }}>
          {stack.map((r, i) => (
            <View key={keyOf(r)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, display: i === stack.length - 1 ? 'flex' : 'none' }}>
              {renderRoute(r)}
            </View>
          ))}
        </View>
        {!FULL.has(top.name) && <TabBar tab={tab} onTab={onTab} />}
      </View>
    </NavProvider>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, SpaceGrotesk_600SemiBold });
  const [dataReady, setDataReady] = useState(false);
  useEffect(() => {
    if (fontsLoaded && dataReady) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, dataReady]);
  return (
    <SafeAreaProvider style={{ backgroundColor: C.bg }}>
      <StatusBar style="light" />
      <StoreProvider onReady={() => setDataReady(true)}>
        {fontsLoaded ? <Shell /> : <View style={{ flex: 1, backgroundColor: C.bg }} />}
      </StoreProvider>
    </SafeAreaProvider>
  );
}
