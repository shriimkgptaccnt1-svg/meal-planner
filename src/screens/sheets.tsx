import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Icon } from '../icons';
import {
  byName, comboCuisine, DAY_SHORT, dateKey, fmtShort, itemsText, matches, parseKey, recentFor, startOfWeek, suggestFor, addDays,
} from '../logic';
import { uid, useStore } from '../store';
import { C } from '../theme';
import { Dish, Kind, KINDS, MEALS, MealKey, PlateItem, mealInfo } from '../types';
import { Btn, Check, Chip, ChipRow, CuisineChips, CuisineTag, Input, Label, Sheet, Star, T, Toggle } from '../ui';

function DishRow({ dish, reason, onPress, right, color = C.main }: {
  dish: Dish; reason?: string; onPress: () => void; right?: React.ReactNode; color?: string;
}) {
  const { update } = useStore();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({
      flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line,
      opacity: pressed ? 0.6 : 1,
    })}>
      {right}
      <View style={{ flex: 1, gap: 2 }}>
        <T w="medium" size={15}>{dish.name}</T>
        {!!reason && <T size={12} color={C.muted}>{reason}</T>}
      </View>
      {dish.healthy && <T w="semibold" size={12} color={color}>♥</T>}
      <CuisineTag id={dish.cuisineIds[0]} />
      <Star on={dish.fav} size={18} onPress={() => update((d) => {
        const x = d.dishes.find((y) => y.id === dish.id);
        if (x) x.fav = !x.fav;
      })} />
    </Pressable>
  );
}

function Section({ title, color = C.muted, children }: { title: string; color?: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <T w="semibold" size={13} color={color} style={{ marginBottom: 2 }}>{title}</T>
      {children}
    </View>
  );
}

function AddNewRow({ name, onPress, color }: { name: string; onPress: () => void; color: string }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({
      flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 2, borderColor: color, borderStyle: 'dashed', borderRadius: 14,
      paddingVertical: 10, paddingHorizontal: 14, marginBottom: 14, opacity: pressed ? 0.7 : 1,
    })}>
      <Icon name="plus" size={18} color={color} />
      <T w="semibold" size={15} color={color} style={{ flex: 1 }}>Add “{name.trim()}” as a new dish</T>
    </Pressable>
  );
}

/** Single-dish picker for one plate slot: Recent → Suggested → All A–Z. */
export function DishPicker({ visible, onClose, subId, title, sub, plateDishIds, cuisine: cuisine0, onPick }: {
  visible: boolean; onClose: () => void; subId: string; title: string; sub?: string; plateDishIds: string[];
  cuisine: string; onPick: (dishId: string) => void;
}) {
  const { data, update } = useStore();
  const [q, setQ] = useState('');
  const [cuisine, setCuisine] = useState(cuisine0);
  useEffect(() => { if (visible) { setQ(''); setCuisine(cuisine0); } }, [visible]);

  const inSub = (d: Dish) => d.subIds.includes(subId) && (cuisine === 'all' || d.cuisineIds.includes(cuisine));
  const all = data.dishes.filter(inSub).sort(byName);
  const searching = q.trim().length > 0;
  const shown = searching ? data.dishes.filter((d) => d.subIds.includes(subId) && matches(d.name, q)).sort(byName) : all;
  const exact = data.dishes.some((d) => d.name.toLowerCase() === q.trim().toLowerCase() && d.subIds.includes(subId));
  const recent = useMemo(() => (searching ? [] : recentFor(data, inSub, 5)), [data, subId, cuisine, searching]);
  const suggested = useMemo(
    () => (searching ? [] : suggestFor(data, inSub, plateDishIds, new Set(recent.map((r) => r.dish.id)), 4)),
    [data, subId, cuisine, searching, plateDishIds.join()],
  );
  const total = data.dishes.filter((d) => d.subIds.includes(subId)).length;

  const pick = (id: string) => { onPick(id); onClose(); };
  const addNew = () => {
    const name = q.trim();
    const existing = data.dishes.find((d) => d.name.toLowerCase() === name.toLowerCase());
    const id = existing?.id ?? uid('d_');
    update((d) => {
      const x = d.dishes.find((y) => y.id === id);
      if (x) { if (!x.subIds.includes(subId)) x.subIds.push(subId); }
      else d.dishes.push({ id, name, subIds: [subId], cuisineIds: cuisine !== 'all' ? [cuisine] : [] });
    });
    pick(id);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={title} sub={sub} tall>
      <View style={{ paddingHorizontal: 20, gap: 12, paddingBottom: 12 }}>
        <Input icon="search" value={q} onChangeText={setQ} placeholder={`Search ${total} dishes or type a new one`}
          returnKeyType="done" onSubmitEditing={() => { if (searching && !exact) addNew(); }} />
        <CuisineChips value={cuisine} onChange={setCuisine} allowAdd={false} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
        {searching && !exact && <AddNewRow name={q} onPress={addNew} color={C.main} />}
        {recent.length > 0 && (
          <Section title="Recent · newest first" color={C.main}>
            {recent.map((r) => <DishRow key={r.dish.id} dish={r.dish} reason={r.reason} onPress={() => pick(r.dish.id)} />)}
          </Section>
        )}
        {suggested.length > 0 && (
          <Section title="Suggested">
            {suggested.map((r) => <DishRow key={r.dish.id} dish={r.dish} reason={r.reason} onPress={() => pick(r.dish.id)} />)}
          </Section>
        )}
        <Section title={searching ? `Matches · ${shown.length}` : 'All · A–Z'}>
          {shown.map((d) => <DishRow key={d.id} dish={d} onPress={() => pick(d.id)} />)}
          {shown.length === 0 && !searching && <T size={14} color={C.muted} style={{ paddingVertical: 12 }}>No dishes here yet. Type a name above to add one.</T>}
        </Section>
      </ScrollView>
    </Sheet>
  );
}

type SnackFilter = 'all' | 'healthy' | 'Fruit' | 'Chaat' | 'Drink' | string;

/** Multi-select picker over the one shared snack list. */
export function SnackPicker({ visible, onClose, already, onAdd, title }: {
  visible: boolean; onClose: () => void; already: string[]; onAdd: (ids: string[]) => void; title: string;
}) {
  const { data, update } = useStore();
  const [q, setQ] = useState('');
  const [f, setF] = useState<SnackFilter>('all');
  const [sel, setSel] = useState<string[]>([]);
  useEffect(() => { if (visible) { setQ(''); setF('all'); setSel([]); } }, [visible]);

  const pass = (d: Dish) => {
    if (!d.subIds.includes('snack')) return false;
    if (f === 'all') return true;
    if (f === 'healthy') return !!d.healthy;
    if (f === 'Fruit' || f === 'Chaat' || f === 'Drink') return !!d.tags?.includes(f);
    return d.cuisineIds.includes(f);
  };
  const searching = q.trim().length > 0;
  const shown = data.dishes.filter((d) => pass(d) && (!searching || matches(d.name, q))).sort(byName);
  const exact = data.dishes.some((d) => d.subIds.includes('snack') && d.name.toLowerCase() === q.trim().toLowerCase());
  const recent = useMemo(() => (searching ? [] : recentFor(data, pass, 5)), [data, f, searching]);
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const addNew = () => {
    const name = q.trim();
    const existing = data.dishes.find((d) => d.name.toLowerCase() === name.toLowerCase());
    const id = existing?.id ?? uid('d_');
    const cuisines = data.cuisines.map((c) => c.id);
    update((d) => {
      const x = d.dishes.find((y) => y.id === id);
      if (x) { if (!x.subIds.includes('snack')) x.subIds.push('snack'); }
      else {
        d.dishes.push({
          id, name, subIds: ['snack'], cuisineIds: cuisines.includes(f) ? [f] : [],
          healthy: f === 'healthy' || undefined,
          tags: f === 'Fruit' || f === 'Chaat' || f === 'Drink' ? [f] : undefined,
        });
      }
    });
    setSel((s) => [...s, id]);
    setQ('');
  };

  const row = (d: Dish, reason?: string) => {
    const on = sel.includes(d.id);
    const had = already.includes(d.id);
    return (
      <DishRow key={d.id} dish={d} reason={had ? 'Already on this plate' : reason} color={C.snack}
        onPress={() => (had ? null : toggle(d.id))} right={<Check on={on || had} color={had ? C.faint : C.snack} />} />
    );
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={title} sub="One list for all three snacks · pick one or more" tall
      footer={<Btn title={sel.length ? `Add ${sel.length} item${sel.length > 1 ? 's' : ''}` : 'Pick items to add'} color={C.snack}
        disabled={!sel.length} onPress={() => { onAdd(sel); onClose(); }} />}>
      <View style={{ paddingHorizontal: 20, gap: 12, paddingBottom: 12 }}>
        <Input icon="search" value={q} onChangeText={setQ} placeholder="Search snacks & drinks or type a new one"
          returnKeyType="done" onSubmitEditing={() => { if (searching && !exact) addNew(); }} />
        <ChipRow>
          {([['all', 'All'], ['healthy', '♥ Healthy'], ['Fruit', 'Fruit'], ['Chaat', 'Chaat'], ['Drink', 'Drinks']] as const).map(([k, l]) => (
            <Chip key={k} label={l} on={f === k} color={C.snack} onPress={() => setF(k)} />
          ))}
          {data.cuisines.filter((c) => !c.hidden).map((c) => (
            <Chip key={c.id} label={c.name} dot={c.color} on={f === c.id} color={C.snack} onPress={() => setF(c.id)} />
          ))}
        </ChipRow>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}>
        {searching && !exact && <AddNewRow name={q} onPress={addNew} color={C.snack} />}
        {recent.length > 0 && <Section title="Recent · newest first" color={C.snack}>{recent.map((r) => row(r.dish, r.reason))}</Section>}
        <Section title={searching ? `Matches · ${shown.length}` : 'All · A–Z'}>
          {shown.map((d) => row(d))}
        </Section>
      </ScrollView>
    </Sheet>
  );
}

/** Save the current plate as a combo. */
export function SaveComboSheet({ visible, onClose, kind, items, onSaved }: {
  visible: boolean; onClose: () => void; kind: Kind; items: PlateItem[]; onSaved?: () => void;
}) {
  const { data, update } = useStore();
  const [name, setName] = useState('');
  const [showFor, setShowFor] = useState<Kind[]>([kind]);
  const [fav, setFav] = useState(false);
  useEffect(() => { if (visible) { setName(''); setShowFor(kind === 'lunch' || kind === 'dinner' ? ['lunch', 'dinner'] : [kind]); setFav(false); } }, [visible]);
  const cuisine = comboCuisine(data, items);
  const color = kind === 'snacks' ? C.snack : C.main;
  const save = () => {
    update((d) => {
      d.combos.unshift({ id: uid('c_'), name: name.trim(), showFor, items: items.map((i) => ({ ...i })), fav });
    });
    onClose();
    onSaved?.();
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Save as combo" sub="Next time, one tap fills the plate"
      footer={<Btn title="Save combo" color={color} disabled={!name.trim() || !showFor.length || !items.length} onPress={save} />}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, gap: 16 }}>
        <View>
          <Label>Name</Label>
          <Input value={name} onChangeText={setName} placeholder="e.g. Sunday thali" autoFocus />
        </View>
        <View>
          <Label>Dishes · {items.length}</Label>
          <View style={{ backgroundColor: C.surf, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 12 }}>
            <T size={15} style={{ lineHeight: 21 }}>{itemsText(data, items) || 'No dishes on this plate yet'}</T>
          </View>
        </View>
        <View>
          <Label>Show it for</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {KINDS.map((k) => (
              <Chip key={k.key} label={k.label} color={k.key === 'snacks' ? C.snack : C.main} on={showFor.includes(k.key)}
                onPress={() => setShowFor((s) => (s.includes(k.key) ? s.filter((x) => x !== k.key) : [...s, k.key]))} />
            ))}
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T size={14} color={C.muted} style={{ flex: 1 }}>Cuisine (set from the dishes)</T>
          {cuisine ? <CuisineTag id={cuisine} /> : <T size={13} color={C.muted}>None</T>}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <T w="medium" size={15}>Favourite</T>
            <T size={12} color={C.muted}>Favourites show first in “Start from a combo”</T>
          </View>
          <Toggle on={fav} onChange={setFav} color={color} />
        </View>
      </ScrollView>
    </Sheet>
  );
}

/** Copy a planned meal to one or more other days. */
export function CopySheet({ visible, onClose, fromDay, meal }: {
  visible: boolean; onClose: () => void; fromDay: string; meal: MealKey;
}) {
  const { data, update } = useStore();
  const info = mealInfo(meal);
  const group = MEALS.filter((m) => (info.kind === 'snacks') === (m.kind === 'snacks'));
  const [to, setTo] = useState<MealKey>(meal);
  const [days, setDays] = useState<string[]>([]);
  const start = startOfWeek(parseKey(fromDay));
  const grid = Array.from({ length: 14 }, (_, i) => addDays(start, i));
  const items = data.plan[fromDay]?.[meal]?.items ?? [];
  const color = info.kind === 'snacks' ? C.snack : C.main;
  const copy = () => {
    update((d) => {
      for (const k of days) {
        d.plan[k] = d.plan[k] ?? {};
        d.plan[k][to] = { items: items.map((i) => ({ ...i })) };
      }
    });
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Copy to another day" sub={itemsText(data, items)}
      footer={<Btn title={days.length ? `Copy to ${days.length} day${days.length > 1 ? 's' : ''}` : 'Pick days'} color={color} disabled={!days.length} onPress={copy} />}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, gap: 16 }}>
        <View>
          <Label>Copy into</Label>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {group.map((m) => <Chip key={m.key} label={m.label} color={color} on={to === m.key} onPress={() => setTo(m.key)} />)}
          </View>
        </View>
        <View>
          <Label>Days · this week and next</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {grid.map((x) => {
              const k = dateKey(x);
              const on = days.includes(k);
              const has = (data.plan[k]?.[to]?.items.length ?? 0) > 0;
              const self = k === fromDay && to === meal;
              return (
                <Pressable key={k} disabled={self} onPress={() => setDays((s) => (on ? s.filter((y) => y !== k) : [...s, k]))}
                  style={{
                    width: '13%', flexGrow: 1, height: 58, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
                    borderWidth: 1, borderColor: on ? color : C.gline, backgroundColor: on ? color : C.glass, opacity: self ? 0.3 : 1,
                  }}>
                  <T w="medium" size={11} color={on ? C.dark : C.muted}>{DAY_SHORT[x.getDay()]}</T>
                  <T w="semibold" size={16} color={on ? C.dark : C.ink}>{x.getDate()}</T>
                  {has && <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 2, backgroundColor: on ? C.dark : color }} />}
                </Pressable>
              );
            })}
          </View>
          <T size={12} color={C.muted} style={{ marginTop: 8 }}>
            {fmtShort(grid[0])} – {fmtShort(grid[13])}. A dot means that meal is already planned; copying replaces it.
          </T>
        </View>
      </ScrollView>
    </Sheet>
  );
}
