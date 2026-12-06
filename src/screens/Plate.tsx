import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../icons';
import { comboCuisine, comboHealthy, DAY_LONG, dishMap, fmtShort, itemsText, parseKey, plateSlots, subName } from '../logic';
import { LeaveGuard, useNav } from '../nav';
import { uid, useStore } from '../store';
import { C } from '../theme';
import { Kind, MealKey, PlateItem, mealInfo } from '../types';
import { Btn, Chip, CuisineChips, CuisineTag, Header, Input, Label, Sheet, T, TitleRow, Toggle } from '../ui';
import { DishPicker, SaveComboSheet, SnackPicker } from './sheets';

const kindColor = (k: Kind) => (k === 'snacks' ? C.snack : C.main);

/** "Add a section" on a plate: switch on an existing section or create a new one for this meal. */
function AddSectionSheet({ visible, onClose, kind, available, onAdded, contextLabel }: {
  visible: boolean; onClose: () => void; kind: Kind; available: string[]; onAdded: (subId: string) => void; contextLabel: string;
}) {
  const { data, update } = useStore();
  const [name, setName] = useState('');
  const [always, setAlways] = useState(false);
  useEffect(() => { if (visible) { setName(''); setAlways(false); } }, [visible]);
  const mealLabel = kind;
  const add = (subId: string) => {
    if (always) update((d) => { const t = d.templates[kind].find((x) => x.subId === subId); if (t) t.enabled = true; });
    onClose();
    onAdded(subId);
  };
  const create = () => {
    const n = name.trim();
    if (!n) return;
    const id = uid('sub_');
    update((d) => {
      d.subs.push({ id, name: n, custom: true });
      d.templates[kind].push({ subId: id, enabled: always });
    });
    onClose();
    onAdded(id);
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Add a section" sub={`To ${contextLabel}`} tall>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30, gap: 12 }}>
        {available.length > 0 && (
          <View>
            <Label>Sections not on this plate</Label>
            {available.map((subId) => {
              const dishes = data.dishes.filter((d) => d.subIds.includes(subId));
              return (
                <View key={subId} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T w="semibold" size={15}>{subName(data, subId, kind)}</T>
                    <T size={12} color={C.muted} numberOfLines={1}>{dishes.length} dishes{dishes.length ? ' · ' + dishes.slice(0, 3).map((d) => d.name).join(', ') : ''}</T>
                  </View>
                  <Btn title="Add" icon="plus" kind="outline" height={36} onPress={() => add(subId)} />
                </View>
              );
            })}
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}>
          <T w="semibold" size={12} color={C.main} style={{ letterSpacing: 0.7, textTransform: 'uppercase' }}>{available.length ? 'Or create a new one' : 'Create a new section'}</T>
          <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Input boxStyle={{ flex: 1 }} value={name} onChangeText={setName} placeholder="e.g. Soup, Salad, Chutney" returnKeyType="done" onSubmitEditing={create} />
          <Btn title="Create" height={46} disabled={!name.trim()} onPress={create} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surf, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <T w="medium" size={15}>Show on every {mealLabel} plate</T>
            <T size={12} color={C.muted}>Off: only this plate. You can change it later in Plate templates.</T>
          </View>
          <Toggle on={always} onChange={setAlways} />
        </View>
      </ScrollView>
    </Sheet>
  );
}

/** The plate itself: slots for main meals, a free list for snacks. Shared by the meal plate and the combo editor. */
export function PlateEditor({ kind, items, setItems, cuisine, contextLabel }: {
  kind: Kind; items: PlateItem[]; setItems: (f: (p: PlateItem[]) => PlateItem[]) => void; cuisine: string; contextLabel: string;
}) {
  const { data } = useStore();
  const m = dishMap(data);
  const color = kindColor(kind);
  // picker target: replace item at index, or add to a slot
  const [pick, setPick] = useState<{ subId: string; index?: number } | null>(null);
  const [snackOpen, setSnackOpen] = useState(false);
  const slots = plateSlots(data, kind, items);
  const hiddenSlots = data.templates[kind].filter((s) => !slots.some((x) => x.subId === s.subId));
  const [extraSlots, setExtraSlots] = useState<string[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const remove = (idx: number) => setItems((p) => p.filter((_, i) => i !== idx));

  const filledRow = (it: PlateItem, idx: number, label: string, canAdd: boolean) => {
    const d = m.get(it.dishId);
    return (
      <Pressable key={idx + it.dishId} onPress={() => setPick({ subId: it.subId, index: idx })}
        style={({ pressed }) => [{
          flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: color + '24', borderWidth: 2, borderColor: color,
          borderRadius: 14, paddingVertical: 8, paddingLeft: 14, paddingRight: 4, opacity: pressed ? 0.8 : 1,
        }]}>
        <View style={{ flex: 1, gap: 2 }}>
          {!!label && <T w="semibold" size={11} color={color} style={{ letterSpacing: 0.6, textTransform: 'uppercase' }}>{label}</T>}
          <T w="semibold" size={15}>{d?.name ?? 'Unknown dish'}</T>
        </View>
        <CuisineTag id={d?.cuisineIds[0]} />
        {canAdd && (
          <Pressable hitSlop={6} accessibilityLabel={`Add another ${label}`} onPress={() => setPick({ subId: it.subId })}
            style={{ width: 34, height: 36, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="plus" size={16} color={C.muted} />
          </Pressable>
        )}
        <Pressable hitSlop={6} accessibilityLabel={`Remove ${d?.name}`} onPress={() => remove(idx)}
          style={{ width: 34, height: 36, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="x" size={16} color={C.muted} />
        </Pressable>
      </Pressable>
    );
  };

  const onPick = (dishId: string) => {
    if (!pick) return;
    setItems((p) => {
      if (pick.index !== undefined) return p.map((it, i) => (i === pick.index ? { subId: pick.subId, dishId } : it));
      if (p.some((it) => it.subId === pick.subId && it.dishId === dishId)) return p;
      return [...p, { subId: pick.subId, dishId }];
    });
  };

  if (kind === 'snacks') {
    return (
      <View style={{ gap: 8 }}>
        {items.map((it, i) => filledRow(it, i, '', false))}
        <Pressable onPress={() => setSnackOpen(true)}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 52, borderWidth: 2, borderColor: color, borderRadius: 14, opacity: pressed ? 0.7 : 1 })}>
          <Icon name="plus" size={16} color={color} />
          <T w="semibold" size={15} color={color}>{items.length ? 'Add more' : 'Add snacks or drinks'}</T>
        </Pressable>
        <SnackPicker visible={snackOpen} onClose={() => setSnackOpen(false)} title={contextLabel}
          already={items.map((i) => i.dishId)}
          onAdd={(ids) => setItems((p) => [...p, ...ids.map((dishId) => ({ subId: 'snack', dishId }))])} />
      </View>
    );
  }

  const shownSlots = [...slots, ...hiddenSlots.filter((s) => extraSlots.includes(s.subId))];
  const addable = hiddenSlots.filter((s) => !extraSlots.includes(s.subId));
  const pickSubName = pick ? subName(data, pick.subId, kind) : '';

  return (
    <View style={{ gap: 8 }}>
      {shownSlots.map((s) => {
        const label = subName(data, s.subId, kind);
        const mine = items.map((it, i) => ({ it, i })).filter((x) => x.it.subId === s.subId);
        if (mine.length) return mine.map(({ it, i }) => filledRow(it, i, label, true));
        const examples = data.dishes.filter((d) => d.subIds.includes(s.subId) && (cuisine === 'all' || d.cuisineIds.includes(cuisine))).slice(0, 2).map((d) => d.name);
        return (
          <Pressable key={s.subId} onPress={() => setPick({ subId: s.subId })}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 2, borderColor: color, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 14, opacity: pressed ? 0.7 : 1 })}>
            <View style={{ flex: 1, gap: 2 }}>
              <T w="semibold" size={11} color={color} style={{ letterSpacing: 0.6, textTransform: 'uppercase' }}>{label}</T>
              <T size={13} color={C.muted} numberOfLines={1}>{examples.length ? `e.g. ${examples.join(', ')}` : 'Tap to choose'}</T>
            </View>
            <Icon name="plus" size={16} color={color} />
            <T w="semibold" size={14} color={color}>Choose</T>
          </Pressable>
        );
      })}
      <Pressable onPress={() => setAddOpen(true)} accessibilityRole="button"
        style={({ pressed }) => ({ height: 50, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: C.gline, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: pressed ? 0.7 : 1 })}>
        <Icon name="plus" size={18} color={color} />
        <T w="semibold" size={15}>Add section</T>
      </Pressable>
      <AddSectionSheet visible={addOpen} onClose={() => setAddOpen(false)} kind={kind} contextLabel={contextLabel}
        available={addable.map((s) => s.subId)}
        onAdded={(subId) => { setExtraSlots((x) => [...x, subId]); setTimeout(() => setPick({ subId }), 350); }} />
      <DishPicker visible={!!pick} onClose={() => setPick(null)} subId={pick?.subId ?? ''} title={pickSubName}
        sub={`For ${contextLabel}`} plateDishIds={items.map((i) => i.dishId)} cuisine={cuisine} onPick={onPick} />
    </View>
  );
}

function BottomBar({ children }: { children: React.ReactNode }) {
  const ins = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: C.bar, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 14, paddingHorizontal: 20, paddingBottom: ins.bottom + 14, flexDirection: 'row', gap: 10 }}>
      {children}
    </View>
  );
}

export function useLeaveGuard(dirty: boolean) {
  const nav = useNav();
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  useEffect(() => {
    LeaveGuard.current = () => {
      if (!dirtyRef.current) return true;
      Alert.alert('Discard changes?', 'Your changes to this plate are not saved.', [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: () => { LeaveGuard.current = null; nav.pop(); } },
      ]);
      return false;
    };
    return () => { LeaveGuard.current = null; };
  }, []);
}

export default function Plate({ date, meal }: { date: string; meal: MealKey }) {
  const { data, update } = useStore();
  const nav = useNav();
  const info = mealInfo(meal);
  const kind = info.kind;
  const color = kindColor(kind);
  const saved = data.plan[date]?.[meal]?.items ?? [];
  const [items, setItemsState] = useState<PlateItem[]>(saved);
  const [dirty, setDirty] = useState(false);
  const setItems = (f: (p: PlateItem[]) => PlateItem[]) => { setItemsState(f); setDirty(true); };
  const [cuisine, setCuisine] = useState('all');
  const [saveCombo, setSaveCombo] = useState(false);
  useLeaveGuard(dirty);
  const d = parseKey(date);
  const dayName = DAY_LONG[d.getDay()];

  const combos = useMemo(() => data.combos
    .filter((c) => !c.hidden && c.showFor.includes(kind))
    .filter((c) => cuisine === 'all' || comboCuisine(data, c.items) === cuisine)
    .sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0)), [data, kind, cuisine]);

  const save = () => {
    update((x) => {
      x.plan[date] = x.plan[date] ?? {};
      if (items.length) x.plan[date][meal] = { items };
      else delete x.plan[date][meal];
    });
    LeaveGuard.current = null;
    nav.pop();
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header>
        <TitleRow title={`${info.label} plate`} sub={`${dayName}, ${fmtShort(d)} · ${info.time}`} />
        <CuisineChips value={cuisine} onChange={setCuisine} />
      </Header>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 14, paddingBottom: 24 }}>
        <View>
          <Label>Start from a combo</Label>
          {combos.length === 0 ? (
            <T size={13} color={C.muted}>No combos for this cuisine yet.</T>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
              {combos.map((c) => (
                <Pressable key={c.id} onPress={() => setItems(() => c.items.map((i) => ({ ...i })))}
                  style={({ pressed }) => ({ width: 168, backgroundColor: C.surf, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, gap: 6, opacity: pressed ? 0.7 : 1 })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <T w="semibold" size={14} numberOfLines={1} style={{ flex: 1 }}>{c.name}</T>
                    {c.fav && <Icon name="star" size={13} color={color} fill={color} />}
                  </View>
                  <T size={12} color={C.muted} numberOfLines={2} style={{ lineHeight: 16 }}>{itemsText(data, c.items)}</T>
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                    <CuisineTag id={comboCuisine(data, c.items)} />
                    {comboHealthy(data, c) && <T w="semibold" size={12} color={color}>♥</T>}
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Label>Your plate · {items.length} dish{items.length === 1 ? '' : 'es'}</Label>
            {items.length > 0 && (
              <Pressable onPress={() => setItems(() => [])} hitSlop={8}><T w="semibold" size={13} color={C.muted} style={{ marginBottom: 6 }}>Clear all</T></Pressable>
            )}
          </View>
          <PlateEditor kind={kind} items={items} setItems={setItems} cuisine={cuisine} contextLabel={`${dayName} ${info.label.toLowerCase()}`} />
        </View>
      </ScrollView>
      <BottomBar>
        <Btn title="Save as combo" icon="star" kind="outline" color={color} style={{ flex: 1 }} disabled={!items.length} onPress={() => setSaveCombo(true)} />
        <Btn title={`Save ${info.label.toLowerCase()}`} color={color} style={{ flex: 1 }} onPress={save} />
      </BottomBar>
      <SaveComboSheet visible={saveCombo} onClose={() => setSaveCombo(false)} kind={kind} items={items} />
    </View>
  );
}

/** New combo / edit combo (Settings → Combos). */
export function ComboEdit({ id, kind: kind0, items: items0 }: { id?: string; kind?: Kind; items?: PlateItem[] }) {
  const { data, update } = useStore();
  const nav = useNav();
  const existing = id ? data.combos.find((c) => c.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [showFor, setShowFor] = useState<Kind[]>(existing?.showFor ?? [kind0 ?? 'lunch']);
  const [fav, setFav] = useState(!!existing?.fav);
  const [items, setItemsState] = useState<PlateItem[]>(existing?.items ?? items0 ?? []);
  const [dirty, setDirty] = useState(false);
  const [cuisine, setCuisine] = useState('all');
  const setItems = (f: (p: PlateItem[]) => PlateItem[]) => { setItemsState(f); setDirty(true); };
  useLeaveGuard(dirty);
  const layout: Kind = showFor.includes('snacks') && showFor.length === 1 ? 'snacks' : (showFor.find((k) => k !== 'snacks') ?? 'lunch');
  const color = kindColor(layout);
  const cc = comboCuisine(data, items);

  const save = () => {
    update((d) => {
      const data2 = { name: name.trim(), showFor, items, fav };
      const c = id ? d.combos.find((x) => x.id === id) : undefined;
      if (c) {
        const changed = JSON.stringify([c.name, c.showFor, c.items]) !== JSON.stringify([data2.name, data2.showFor, data2.items]);
        Object.assign(c, data2);
        if (c.preloaded && changed) c.edited = true;
      } else {
        d.combos.unshift({ id: 'c_' + Date.now().toString(36), ...data2 });
      }
    });
    LeaveGuard.current = null;
    nav.pop();
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header>
        <TitleRow title={existing ? 'Edit combo' : 'New combo'} sub={existing?.preloaded ? (existing.edited ? 'Preloaded · edited' : 'Preloaded') : 'Yours'} />
      </Header>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 14, gap: 16, paddingBottom: 24 }}>
        <View>
          <Label>Name</Label>
          <Input value={name} onChangeText={(t) => { setName(t); setDirty(true); }} placeholder="e.g. Sunday thali" />
        </View>
        <View>
          <Label>Show it for</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(['breakfast', 'lunch', 'dinner', 'snacks'] as Kind[]).map((k) => (
              <Chip key={k} label={k[0].toUpperCase() + k.slice(1)} color={kindColor(k)} on={showFor.includes(k)}
                onPress={() => { setDirty(true); setShowFor((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k])); }} />
            ))}
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T w="medium" size={15} style={{ flex: 1 }}>Favourite</T>
          <Toggle on={fav} onChange={(v) => { setFav(v); setDirty(true); }} color={color} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T size={14} color={C.muted} style={{ flex: 1 }}>Cuisine (set from the dishes)</T>
          {cc ? <CuisineTag id={cc} /> : <T size={13} color={C.muted}>None yet</T>}
        </View>
        <View>
          <Label>Dishes · {items.length}</Label>
          <View style={{ marginBottom: 10 }}><CuisineChips value={cuisine} onChange={setCuisine} /></View>
          <PlateEditor kind={layout} items={items} setItems={setItems} cuisine={cuisine} contextLabel={`${name.trim() || 'this combo'}`} />
        </View>
      </ScrollView>
      <BottomBar>
        <Btn title="Save combo" color={color} style={{ flex: 1 }} disabled={!name.trim() || !items.length || !showFor.length} onPress={save} />
      </BottomBar>
    </View>
  );
}

