import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Icon, IconName } from '../icons';
import { byName, matches, recipeMark, RecipeMark, subLabel, subName } from '../logic';
import { useNav } from '../nav';
import { useStore } from '../store';
import { C } from '../theme';
import { Dish, Kind, Recipe } from '../types';
import { Chip, CuisineTag, Empty, Fab, Header, Input, MealTabs, T } from '../ui';

// Remember the chosen meal tab while the app is open.
let lastKind: Kind = 'lunch';
const PREVIEW = 3;

function Marker({ mark }: { mark: RecipeMark }) {
  const spec: { bg: string; fg: string; icon: IconName; text: string; dashed?: boolean } =
    mark === 'video' ? { bg: '#FF3D3D22', fg: '#FF6B6B', icon: 'play', text: 'Video' }
      : mark === 'full' ? { bg: C.snack + '22', fg: C.snack, icon: 'book', text: 'Recipe' }
        : { bg: 'transparent', fg: C.muted, icon: 'plus', text: 'Recipe', dashed: true };
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: 4, height: 26, paddingHorizontal: 8, borderRadius: 8,
      backgroundColor: spec.bg, borderWidth: spec.dashed ? 1 : 0, borderStyle: 'dashed', borderColor: C.gline,
    }}>
      <Icon name={spec.icon} size={12} color={spec.fg} fill={mark === 'video' ? spec.fg : 'none'} width={mark === 'video' ? 0 : 2} />
      <T w={spec.dashed ? 'medium' : 'semibold'} size={12} color={spec.fg}>{spec.text}</T>
    </View>
  );
}

interface Group { key: string; title: string; dishes: Dish[] }

export default function Directory() {
  const { data } = useStore();
  const nav = useNav();
  const [kind, setKindState] = useState<Kind>(lastKind);
  const setKind = (k: Kind) => { lastKind = k; setKindState(k); setOpen(new Set()); };
  const [onlyRecipes, setOnlyRecipes] = useState(false);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Set<string>>(new Set());

  const recipeOf = useMemo(() => {
    const m = new Map<string, Recipe>();
    for (const r of data.recipes) if (r.dishId) m.set(r.dishId, r);
    return m;
  }, [data.recipes]);
  const markOf = (d: Dish) => recipeMark(recipeOf.get(d.id));

  const groups: Group[] = useMemo(() => {
    if (kind === 'snacks') {
      const snacks = data.dishes.filter((d) => d.subIds.includes('snack')).sort(byName);
      const by = (t: string) => snacks.filter((d) => d.tags?.includes(t as never));
      const tagged = new Set([...by('Fruit'), ...by('Chaat'), ...by('Drink')].map((d) => d.id));
      return [
        { key: 'other', title: 'Snacks', dishes: snacks.filter((d) => !tagged.has(d.id)) },
        { key: 'Chaat', title: 'Chaat', dishes: by('Chaat') },
        { key: 'Fruit', title: 'Fruit', dishes: by('Fruit') },
        { key: 'Drink', title: 'Drinks', dishes: by('Drink') },
      ];
    }
    const slots = [...data.templates[kind]];
    // General first, then the plate order
    slots.sort((a, b) => (a.subId.startsWith('gen_') ? -1 : 0) - (b.subId.startsWith('gen_') ? -1 : 0));
    return slots.map((s) => ({
      key: s.subId, title: subName(data, s.subId, kind),
      dishes: data.dishes.filter((d) => d.subIds.includes(s.subId)).sort(byName),
    }));
  }, [data, kind]);

  const total = new Set(groups.flatMap((g) => g.dishes.map((d) => d.id)));
  const withRecipe = [...total].filter((id) => recipeOf.has(id) && markOf(data.dishes.find((d) => d.id === id)!)).length;
  const searching = q.trim().length > 0;
  const results = searching ? data.dishes.filter((d) => matches(d.name, q)).sort(byName) : [];

  const openDish = (d: Dish) => {
    const r = recipeOf.get(d.id);
    if (r && recipeMark(r)) nav.push({ name: 'recipe', id: r.id });
    else nav.push({ name: 'dishEdit', dishId: d.id });
  };

  const row = (d: Dish, last: boolean, sub?: string) => (
    <Pressable key={d.id} onPress={() => openDish(d)} style={({ pressed }) => ({
      flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10,
      borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line, opacity: pressed ? 0.6 : 1,
    })}>
      <View style={{ flex: 1, gap: 2 }}>
        <T w="medium" size={15}>{d.name}</T>
        {!!sub && <T size={12} color={C.muted}>{sub}</T>}
      </View>
      <CuisineTag id={d.cuisineIds[0]} />
      <Marker mark={markOf(d)} />
    </Pressable>
  );

  const color = kind === 'snacks' ? C.snack : C.main;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header>
        <T w="head" size={26} style={{ letterSpacing: -0.5 }}>Recipes</T>
        <Input icon="search" value={q} onChangeText={setQ} placeholder="Search dishes & recipes" />
        {!searching && <MealTabs value={kind} onChange={setKind} />}
      </Header>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 10, paddingBottom: 100 }}>
        {searching ? (
          <View style={{ backgroundColor: C.surf, borderWidth: 1, borderColor: C.line, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6 }}>
            <T w="semibold" size={12} color={C.muted} style={{ marginTop: 6, letterSpacing: 0.6, textTransform: 'uppercase' }}>Results · {results.length}</T>
            {results.map((d, i) => row(d, i === results.length - 1, d.subIds.map((s) => subLabel(data, s)).filter((v, j, a) => a.indexOf(v) === j).join(', ')))}
            {results.length === 0 && <Empty text="Nothing found. Tap Add to create it." />}
          </View>
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip label={`All dishes  ${total.size}`} on={!onlyRecipes} color={C.snack} onPress={() => setOnlyRecipes(false)} />
              <Chip label={`With recipe  ${withRecipe}`} on={onlyRecipes} color={C.snack} onPress={() => setOnlyRecipes(true)} />
            </View>
            {groups.map((g) => {
              const list = onlyRecipes ? g.dishes.filter((d) => markOf(d)) : g.dishes;
              if (!list.length) return null;
              const expanded = open.has(g.key) || onlyRecipes;
              const shown = expanded ? list : list.slice(0, PREVIEW);
              return (
                <View key={g.key} style={{ backgroundColor: C.surf, borderWidth: 1, borderColor: C.line, borderRadius: 16, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 8 }}>
                  <T w="semibold" size={12} color={color} style={{ letterSpacing: 0.6, textTransform: 'uppercase' }}>
                    {g.title} <T size={12} color={C.muted}>· {list.length}</T>
                  </T>
                  {shown.map((d, i) => row(d, i === shown.length - 1))}
                  {list.length > PREVIEW && !onlyRecipes && (
                    <Pressable hitSlop={6} onPress={() => setOpen((s) => { const n = new Set(s); if (n.has(g.key)) n.delete(g.key); else n.add(g.key); return n; })}
                      style={{ paddingTop: 6, paddingBottom: 2 }}>
                      <T size={13} color={C.muted}>{expanded ? 'Show less ▴' : `Show all ${list.length} ▾`}</T>
                    </Pressable>
                  )}
                </View>
              );
            })}
            {onlyRecipes && withRecipe === 0 && <Empty text="No recipes saved for this meal yet. Tap + Recipe on a dish, or Add." />}
          </>
        )}
      </ScrollView>
      <Fab label="Add" icon="plus" onPress={() => nav.push({ name: 'dishEdit', kind })} />
    </View>
  );
}
