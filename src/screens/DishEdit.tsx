import * as Clipboard from 'expo-clipboard';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../icons';
import { kindsOfDish, subName, youtubeId } from '../logic';
import { LeaveGuard, useNav } from '../nav';
import { GENERAL } from '../seed';
import { uid, useStore } from '../store';
import { C } from '../theme';
import { AppData, Dish, Ingredient, Kind, KINDS, Recipe } from '../types';
import { Btn, Chip, CuisineChips, Fab, Header, Input, Label, T, TitleRow } from '../ui';
import { useLeaveGuard } from './Plate';
import { VideoCard } from './Recipes';

const A = C.snack;

function sectionOf(data: AppData, d: Dish): string {
  return d.subIds.find((s) => s !== 'snack' && !s.startsWith('gen_') && data.subs.some((x) => x.id === s)) ?? 'general';
}

async function videoTitle(url: string): Promise<string | null> {
  if (!youtubeId(url)) return null;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 5000);
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, { signal: ctl.signal });
    clearTimeout(t);
    if (!res.ok) return null;
    const j = await res.json();
    return typeof j.title === 'string' && j.title.trim() ? j.title.trim() : null;
  } catch {
    return null;
  }
}

interface Form {
  dishId?: string; name: string; kinds: Kind[]; section: string; cuisine: string;
  link: string; more: { url: string; title: string }[]; time: string; serves: string;
  ingredients: Ingredient[]; steps: string[]; notes: string;
}

function formFor(data: AppData, dishId?: string, kind?: Kind): Form {
  const d = dishId ? data.dishes.find((x) => x.id === dishId) : undefined;
  if (!d) {
    return { name: '', kinds: [kind ?? 'lunch'], section: 'general', cuisine: 'all', link: '', more: [], time: '', serves: '', ingredients: [], steps: [], notes: '' };
  }
  const r = data.recipes.find((x) => x.dishId === d.id);
  const yt = r?.links.find((l) => youtubeId(l.url)) ?? r?.links[0];
  return {
    dishId: d.id, name: d.name, kinds: kindsOfDish(data, d), section: sectionOf(data, d), cuisine: d.cuisineIds[0] ?? 'all',
    link: yt?.url ?? '', more: (r?.links ?? []).filter((l) => l !== yt).map((l) => ({ ...l })),
    time: r?.timeMins ? String(r.timeMins) : '', serves: r?.serves ? String(r.serves) : '',
    ingredients: (r?.ingredients ?? []).map((i) => ({ ...i })), steps: [...(r?.steps ?? [])], notes: r?.notes ?? '',
  };
}

export default function DishEdit({ dishId, kind }: { dishId?: string; kind?: Kind }) {
  const { data, update } = useStore();
  const nav = useNav();
  const ins = useSafeAreaInsets();
  const [f, setF] = useState<Form>(() => formFor(data, dishId, kind));
  const [dirty, setDirty] = useState(false);
  const [placementTouched, setPlacementTouched] = useState(!dishId);
  const [ddOpen, setDdOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  useLeaveGuard(dirty);
  const set = (p: Partial<Form>) => { setF((x) => ({ ...x, ...p })); setDirty(true); };
  const existing = f.dishId ? data.dishes.find((x) => x.id === f.dishId) : undefined;

  const mains = f.kinds.filter((k): k is Exclude<Kind, 'snacks'> => k !== 'snacks');
  const sectionOptions = useMemo(() => {
    const out: { id: string; label: string }[] = [];
    for (const k of mains) {
      for (const s of data.templates[k]) {
        if (s.subId.startsWith('gen_') || out.some((o) => o.id === s.subId)) continue;
        out.push({ id: s.subId, label: s.subId === 'bf_main' ? 'Main / Tiffin' : subName(data, s.subId, k) });
      }
    }
    return out;
  }, [data, mains.join()]);
  const sectionLabel = f.section === 'general' ? 'General' : sectionOptions.find((o) => o.id === f.section)?.label ?? subName(data, f.section);

  // Typing the name of a dish that already exists
  const match = !f.dishId && f.name.trim()
    ? data.dishes.find((x) => x.name.toLowerCase() === f.name.trim().toLowerCase()) : undefined;
  const applyExisting = () => {
    if (!match) return;
    const loaded = formFor(data, match.id);
    setF({ ...loaded, link: f.link || loaded.link });
    setPlacementTouched(false);
    setDirty(true);
  };

  const toggleKind = (k: Kind) => {
    setPlacementTouched(true);
    set({ kinds: f.kinds.includes(k) ? f.kinds.filter((x) => x !== k) : [...f.kinds, k] });
  };

  const hasRecipe = !!(f.link.trim() || f.more.some((l) => l.url.trim()) || f.ingredients.some((i) => i.name.trim()) ||
    f.steps.some((s) => s.trim()) || f.notes.trim() || f.time || f.serves);

  const save = async () => {
    if (!f.kinds.length) { Alert.alert('Pick a meal', 'Choose at least one meal this dish is for.'); return; }
    setSaving(true);
    let name = f.name.trim();
    if (!name && f.link.trim()) name = (await videoTitle(f.link.trim())) ?? '';
    if (!name) name = hasRecipe ? 'Untitled recipe' : 'Untitled dish';
    const links = [
      ...(f.link.trim() ? [{ url: f.link.trim(), title: '' }] : []),
      ...f.more.filter((l) => l.url.trim()).map((l) => ({ url: l.url.trim(), title: l.title.trim() })),
    ];
    let subIds: string[] | null = null;
    if (placementTouched || !existing) {
      subIds = f.kinds.map((k) => {
        if (k === 'snacks') return 'snack';
        if (f.section !== 'general' && data.templates[k].some((t) => t.subId === f.section)) return f.section;
        return GENERAL[k];
      }).filter((v, i, a) => a.indexOf(v) === i);
    }
    const id = f.dishId ?? uid('d_');
    update((d) => {
      let dish = d.dishes.find((x) => x.id === id);
      if (!dish) { dish = { id, name, subIds: [], cuisineIds: [] }; d.dishes.push(dish); }
      dish.name = name;
      if (subIds) dish.subIds = subIds;
      if (f.cuisine === 'all') dish.cuisineIds = [];
      else dish.cuisineIds = [f.cuisine, ...dish.cuisineIds.filter((c) => c !== f.cuisine)];
      const idx = d.recipes.findIndex((r) => r.dishId === id);
      if (hasRecipe) {
        const prev = idx >= 0 ? d.recipes[idx] : undefined;
        const rec: Recipe = {
          id: prev?.id ?? uid('r_'), name, dishId: id, cuisineId: f.cuisine === 'all' ? undefined : f.cuisine, fav: prev?.fav,
          timeMins: Number(f.time) || undefined, serves: Number(f.serves) || undefined,
          ingredients: f.ingredients.filter((i) => i.name.trim()).map((i) => ({ ...i, name: i.name.trim(), qty: i.qty.trim() })),
          steps: f.steps.map((s) => s.trim()).filter(Boolean), links, notes: f.notes.trim(),
        };
        if (idx >= 0) d.recipes[idx] = rec; else d.recipes.push(rec);
      } else if (idx >= 0) {
        d.recipes.splice(idx, 1);
      }
    });
    setSaving(false);
    LeaveGuard.current = null;
    nav.pop();
  };

  const del = () => existing && Alert.alert(`Delete “${existing.name}”?`, 'The dish and its recipe are removed, including from combos and planned meals.', [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Delete', style: 'destructive', onPress: () => {
        update((x) => {
          x.dishes = x.dishes.filter((y) => y.id !== existing.id);
          x.recipes = x.recipes.filter((r) => r.dishId !== existing.id);
          for (const c of x.combos) c.items = c.items.filter((i) => i.dishId !== existing.id);
          for (const day of Object.values(x.plan)) for (const m of Object.values(day ?? {})) if (m) m.items = m.items.filter((i) => i.dishId !== existing.id);
        });
        LeaveGuard.current = null;
        nav.pop();
      },
    },
  ]);

  const paste = async () => {
    try {
      const t = (await Clipboard.getStringAsync()).trim();
      if (t) set({ link: t });
      else Alert.alert('Nothing to paste', 'Copy a YouTube link first (Share → Copy link in YouTube).');
    } catch {}
  };

  const smallX = (onPress: () => void, label: string) => (
    <Pressable onPress={onPress} hitSlop={6} accessibilityLabel={label} style={{ width: 32, height: 46, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="x" size={16} color={C.muted} />
    </Pressable>
  );
  const optional = (t: string) => <Label>{t} <T size={13} color={C.muted}>(optional)</T></Label>;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header>
        <TitleRow title={existing ? 'Edit dish' : 'Add dish'} sub="Only the meal is required" />
      </Header>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 14, gap: 18, paddingBottom: ins.bottom + 110 }}>
        <View>
          {optional('Name')}
          <Input value={f.name} onChangeText={(t) => set({ name: t })} placeholder="e.g. Mor kuzhambu" />
          {match ? (
            <Pressable onPress={applyExisting} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
              <Icon name="link" size={14} color={C.main} />
              <T size={13} color={C.main} style={{ flex: 1 }}>
                “{match.name}” is already in {kindsOfDish(data, match).map((k) => KINDS.find((x) => x.key === k)!.label).join(', ') || 'your list'}. Tap to edit it instead.
              </T>
            </Pressable>
          ) : !f.name.trim() ? (
            <T size={12} color={C.muted} style={{ marginTop: 6 }}>Left empty? It uses the video’s title (when online), or “Untitled”.</T>
          ) : null}
        </View>

        <View>
          <Label>Meal <T w="semibold" size={13} color={C.main}>*</T> <T size={13} color={C.muted}>· pick one or more</T></Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {KINDS.map((k) => (
              <Chip key={k.key} label={(f.kinds.includes(k.key) ? '✓ ' : '') + k.label} on={f.kinds.includes(k.key)}
                color={k.key === 'snacks' ? C.snack : C.main} onPress={() => toggleKind(k.key)} />
            ))}
          </View>
        </View>

        {mains.length > 0 && (
          <View>
            {optional('Section')}
            <Pressable onPress={() => setDdOpen((o) => !o)} style={{
              flexDirection: 'row', alignItems: 'center', minHeight: 46, borderRadius: 12, paddingHorizontal: 12,
              backgroundColor: C.glass, borderWidth: 1, borderColor: ddOpen ? C.main : C.gline,
            }}>
              <T size={15} style={{ flex: 1 }}>{sectionLabel}</T>
              <Icon name={ddOpen ? 'up' : 'down'} size={18} color={ddOpen ? C.main : C.muted} />
            </Pressable>
            {ddOpen && (
              <View style={{ marginTop: 6, backgroundColor: '#2A2340', borderWidth: 1, borderColor: C.gline, borderRadius: 12, overflow: 'hidden' }}>
                {[{ id: 'general', label: 'General' }, ...sectionOptions].map((o, i) => {
                  const on = f.section === o.id;
                  return (
                    <Pressable key={o.id} onPress={() => { setPlacementTouched(true); set({ section: o.id }); setDdOpen(false); }}
                      style={{ flexDirection: 'row', alignItems: 'center', height: 44, paddingHorizontal: 12, backgroundColor: on ? C.main + '1F' : 'transparent', borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                      <T w={on ? 'semibold' : 'regular'} size={15} color={on ? C.main : C.ink} style={{ flex: 1 }}>
                        {o.label}{o.id === 'general' && <T size={12} color={C.muted}>  · when you don’t pick one</T>}
                      </T>
                      {on && <Icon name="check" size={16} color={C.main} />}
                    </Pressable>
                  );
                })}
              </View>
            )}
            {mains.length > 1 && (
              <T size={12} color={C.muted} style={{ marginTop: 6 }}>
                Goes into {sectionLabel} for {mains.map((k) => KINDS.find((x) => x.key === k)!.label).join(' and ')}
              </T>
            )}
          </View>
        )}

        <View>
          {optional('Cuisine')}
          <CuisineChips value={f.cuisine} onChange={(c) => set({ cuisine: c })} allowAdd={false} allLabel="None" />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}>
          <T w="semibold" size={12} color={A} style={{ letterSpacing: 0.7, textTransform: 'uppercase' }}>Recipe (optional)</T>
          <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
        </View>
        <T size={12} color={C.muted} style={{ marginTop: -10 }}>Add any of these to turn the dish into a recipe</T>

        <View>
          <Label>YouTube link</Label>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Input boxStyle={{ flex: 1 }} value={f.link} onChangeText={(t) => set({ link: t })} placeholder="https://youtu.be/…"
              autoCapitalize="none" autoCorrect={false} keyboardType="url" />
            <Pressable onPress={paste} style={({ pressed }) => ({ height: 46, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1.5, borderColor: A, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: pressed ? 0.7 : 1 })}>
              <Icon name="copy" size={16} color={A} />
              <T w="semibold" size={14} color={A}>Paste</T>
            </Pressable>
          </View>
          {!!f.link.trim() && <View style={{ marginTop: 8 }}><VideoCard link={{ url: f.link.trim(), title: f.name.trim() || 'YouTube video' }} /></View>}
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Label>Time (min)</Label>
            <Input value={f.time} keyboardType="number-pad" placeholder="30" onChangeText={(t) => set({ time: t.replace(/\D/g, '') })} />
          </View>
          <View style={{ flex: 1 }}>
            <Label>Serves</Label>
            <Input value={f.serves} keyboardType="number-pad" placeholder="2" onChangeText={(t) => set({ serves: t.replace(/\D/g, '') })} />
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Label style={{ marginBottom: 0 }}>Ingredients</Label>
          {f.ingredients.map((ing, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Input boxStyle={{ flex: 2 }} value={ing.name} placeholder="Ingredient"
                onChangeText={(t) => set({ ingredients: f.ingredients.map((x, j) => (j === i ? { ...x, name: t } : x)) })} />
              <Input boxStyle={{ flex: 1 }} value={ing.qty} placeholder="Qty"
                onChangeText={(t) => set({ ingredients: f.ingredients.map((x, j) => (j === i ? { ...x, qty: t } : x)) })} />
              {smallX(() => set({ ingredients: f.ingredients.filter((_, j) => j !== i) }), 'Remove ingredient')}
            </View>
          ))}
          <Btn title="Add ingredient" icon="plus" kind="outline" color={A} height={44} onPress={() => set({ ingredients: [...f.ingredients, { name: '', qty: '' }] })} />
        </View>

        <View style={{ gap: 8 }}>
          <Label style={{ marginBottom: 0 }}>Steps</Label>
          {f.steps.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
              <T w="semibold" size={14} color={A} style={{ width: 20, paddingTop: 14 }}>{i + 1}.</T>
              <Input boxStyle={{ flex: 1 }} multiline value={s} placeholder="Describe this step"
                onChangeText={(t) => set({ steps: f.steps.map((x, j) => (j === i ? t : x)) })} />
              {smallX(() => set({ steps: f.steps.filter((_, j) => j !== i) }), 'Remove step')}
            </View>
          ))}
          <Btn title="Add step" icon="plus" kind="outline" color={A} height={44} onPress={() => set({ steps: [...f.steps, ''] })} />
        </View>

        <View style={{ gap: 8 }}>
          <Label style={{ marginBottom: 0 }}>More links</Label>
          {f.more.map((l, i) => (
            <View key={i} style={{ gap: 6, backgroundColor: C.surf, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Input boxStyle={{ flex: 1 }} value={l.url} placeholder="https://…" autoCapitalize="none" keyboardType="url"
                  onChangeText={(t) => set({ more: f.more.map((x, j) => (j === i ? { ...x, url: t } : x)) })} />
                {smallX(() => set({ more: f.more.filter((_, j) => j !== i) }), 'Remove link')}
              </View>
              <Input value={l.title} placeholder="Title (optional)"
                onChangeText={(t) => set({ more: f.more.map((x, j) => (j === i ? { ...x, title: t } : x)) })} />
            </View>
          ))}
          <Btn title="Add another link" icon="link" kind="outline" color={A} height={44} onPress={() => set({ more: [...f.more, { url: '', title: '' }] })} />
        </View>

        <View>
          <Label>Notes</Label>
          <Input multiline value={f.notes} onChangeText={(t) => set({ notes: t })} placeholder="Tips for next time…" boxStyle={{ minHeight: 90 }} />
        </View>

        {existing && <Btn title="Delete dish" icon="trash" kind="ghost" color={C.danger} height={46} onPress={del} />}
      </ScrollView>
      <Fab label={saving ? 'Saving…' : 'Save'} icon="check" onPress={saving ? () => {} : save} bottom={ins.bottom + 16} />
    </View>
  );
}
