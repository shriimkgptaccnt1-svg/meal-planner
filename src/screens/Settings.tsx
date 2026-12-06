import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, View } from 'react-native';
import { Icon, IconName } from '../icons';
import { byName, comboCuisine, comboHealthy, itemsText, matches, mealsLabel, subLabel } from '../logic';
import { useNav } from '../nav';
import { buildSeed } from '../seed';
import { isAppData, uid, useStore } from '../store';
import { C, CUISINE_COLORS } from '../theme';
import { Dish, Kind, KINDS, SnackTag } from '../types';
import {
  Badge, Btn, Chip, ChipRow, CuisineChips, CuisineTag, Empty, Header, IconBtn, Input, Label, MealTabs, MenuSheet, Row, Sheet, Star, T,
  TitleRow, Toggle,
} from '../ui';

const kindColor = (k: Kind) => (k === 'snacks' ? C.snack : C.main);

export default function SettingsHome() {
  const { data } = useStore();
  const nav = useNav();
  const items: { icon: IconName; title: string; sub: string; go: () => void }[] = [
    { icon: 'layers', title: 'Plate templates', sub: 'Subcategories for each meal · turn on/off, reorder, add', go: () => nav.push({ name: 'templates' }) },
    { icon: 'star', title: 'Combos', sub: `${data.combos.length} combos · yours and preloaded`, go: () => nav.push({ name: 'combos' }) },
    { icon: 'tag', title: 'Cuisines', sub: data.cuisines.map((c) => c.name).join(', '), go: () => nav.push({ name: 'cuisines' }) },
    { icon: 'list', title: 'Dishes', sub: `${data.dishes.length} dishes · edit, tag, delete`, go: () => nav.push({ name: 'dishes' }) },
    { icon: 'save', title: 'Backup & restore', sub: 'Export your data, or restore from a backup', go: () => nav.push({ name: 'backup' }) },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header><TitleRow back={false} title="Settings" size={26} sub="Everything stays on this phone" /></Header>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 8 }}>
        {items.map((it) => (
          <Row key={it.title} onPress={it.go} style={{ paddingVertical: 14 }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.glass, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={it.icon} size={20} color={C.main} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T w="semibold" size={16}>{it.title}</T>
              <T size={12} color={C.muted} numberOfLines={1}>{it.sub}</T>
            </View>
            <Icon name="right" size={18} color={C.muted} />
          </Row>
        ))}
        <T size={12} color={C.muted} style={{ textAlign: 'center', marginTop: 16 }}>Meal Planner 1.1 · works offline</T>
      </ScrollView>
    </View>
  );
}

function Arrows({ onUp, onDown }: { onUp?: () => void; onDown?: () => void }) {
  return (
    <View style={{ gap: 2 }}>
      <Pressable onPress={onUp} disabled={!onUp} hitSlop={4} accessibilityLabel="Move up" style={{ opacity: onUp ? 1 : 0.25, padding: 2 }}>
        <Icon name="up" size={16} color={C.muted} />
      </Pressable>
      <Pressable onPress={onDown} disabled={!onDown} hitSlop={4} accessibilityLabel="Move down" style={{ opacity: onDown ? 1 : 0.25, padding: 2 }}>
        <Icon name="down" size={16} color={C.muted} />
      </Pressable>
    </View>
  );
}

function move<T>(arr: T[], i: number, j: number) {
  const [x] = arr.splice(i, 1);
  arr.splice(j, 0, x);
}

// ---------------- Plate templates ----------------
export function Templates() {
  const { data, update } = useStore();
  const [kind, setKind] = useState<Kind>('lunch');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const slots = data.templates[kind];
  const color = kindColor(kind);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header>
        <TitleRow title="Plate templates" sub="Which subcategories each plate shows" />
        <MealTabs value={kind} onChange={setKind} />
      </Header>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 8, paddingBottom: 30 }}>
        {slots.map((s, i) => {
          const sub = data.subs.find((x) => x.id === s.subId);
          const dishes = data.dishes.filter((d) => d.subIds.includes(s.subId));
          return (
            <Row key={s.subId} onPress={() => setEditing(s.subId)} style={{ paddingLeft: 8, opacity: s.enabled ? 1 : 0.7 }}>
              <Arrows onUp={i > 0 ? () => update((d) => move(d.templates[kind], i, i - 1)) : undefined}
                onDown={i < slots.length - 1 ? () => update((d) => move(d.templates[kind], i, i + 1)) : undefined} />
              <View style={{ flex: 1, gap: 2 }}>
                <T w="semibold" size={15}>{s.label ?? sub?.name ?? s.subId}{s.label && sub ? <T size={12} color={C.muted}>  ({sub.name})</T> : null}</T>
                <T size={12} color={C.muted} numberOfLines={1}>{dishes.length} dishes · {dishes.slice(0, 3).map((d) => d.name).join(', ')}</T>
              </View>
              <Toggle on={s.enabled} color={color} onChange={(v) => update((d) => { d.templates[kind][i].enabled = v; })} />
            </Row>
          );
        })}
        <Btn title="Add subcategory" icon="plus" kind="outline" color={color} onPress={() => setAdding(true)} style={{ marginTop: 6 }} />
        <T size={12} color={C.muted} style={{ textAlign: 'center', lineHeight: 18 }}>
          Switched-off slots still appear on a plate under “Also add”. Use the arrows to change the order.
        </T>
      </ScrollView>
      <AddSubSheet visible={adding} onClose={() => setAdding(false)} kind={kind} />
      <EditSubSheet subId={editing} kind={kind} onClose={() => setEditing(null)} />
    </View>
  );
}

function AddSubSheet({ visible, onClose, kind }: { visible: boolean; onClose: () => void; kind: Kind }) {
  const { data, update } = useStore();
  const [name, setName] = useState('');
  const [kinds, setKinds] = useState<Kind[]>([kind]);
  const [starters, setStarters] = useState('');
  const [cuisine, setCuisine] = useState('all');
  useEffect(() => { if (visible) { setName(''); setKinds([kind]); setStarters(''); setCuisine('all'); } }, [visible]);
  const reusable = data.subs.filter((s) => !data.templates[kind].some((t) => t.subId === s.id));
  const save = () => {
    const id = uid('sub_');
    update((d) => {
      d.subs.push({ id, name: name.trim(), custom: true });
      for (const k of kinds) d.templates[k].push({ subId: id, enabled: true });
      for (const n of starters.split(',').map((x) => x.trim()).filter(Boolean)) {
        const ex = d.dishes.find((x) => x.name.toLowerCase() === n.toLowerCase());
        if (ex) { if (!ex.subIds.includes(id)) ex.subIds.push(id); }
        else d.dishes.push({ id: uid('d_'), name: n, subIds: [id], cuisineIds: cuisine === 'all' ? [] : [cuisine] });
      }
    });
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="New subcategory" sub="A new slot on the plate, with its own dish list"
      footer={<Btn title="Add subcategory" color={kindColor(kind)} disabled={!name.trim() || !kinds.length} onPress={save} />}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, gap: 16 }}>
        <View>
          <Label>Name</Label>
          <Input value={name} onChangeText={setName} placeholder="e.g. Soup, Salad, Chutney" />
        </View>
        <View>
          <Label>Use it for</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {KINDS.map((k) => (
              <Chip key={k.key} label={k.label} color={kindColor(k.key)} on={kinds.includes(k.key)}
                onPress={() => setKinds((s) => (s.includes(k.key) ? s.filter((x) => x !== k.key) : [...s, k.key]))} />
            ))}
          </View>
        </View>
        <View>
          <Label>Starter dishes (optional)</Label>
          <Input value={starters} onChangeText={setStarters} placeholder="Separate with commas: Tomato soup, Sweet corn soup" multiline />
          <View style={{ marginTop: 10 }}><CuisineChips value={cuisine} onChange={setCuisine} allowAdd={false} /></View>
          <T size={12} color={C.muted} style={{ marginTop: 6 }}>New starter dishes get the cuisine picked above.</T>
        </View>
        {reusable.length > 0 && (
          <View>
            <Label>Or reuse an existing one</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {reusable.map((s) => (
                <Chip key={s.id} label={s.name} icon="plus" dashed onPress={() => {
                  update((d) => { d.templates[kind].push({ subId: s.id, enabled: true }); });
                  onClose();
                }} />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </Sheet>
  );
}

function EditSubSheet({ subId, kind, onClose }: { subId: string | null; kind: Kind; onClose: () => void }) {
  const { data, update } = useStore();
  const sub = data.subs.find((s) => s.id === subId);
  const slot = data.templates[kind].find((s) => s.subId === subId);
  const [name, setName] = useState('');
  useEffect(() => { if (subId) setName(slot?.label ?? sub?.name ?? ''); }, [subId]);
  if (!sub || !slot) return null;
  const save = () => {
    update((d) => {
      const t = d.templates[kind].find((s) => s.subId === subId)!;
      if (t.label) t.label = name.trim();
      else d.subs.find((s) => s.id === subId)!.name = name.trim();
    });
    onClose();
  };
  const removeFromMeal = () => {
    update((d) => { d.templates[kind] = d.templates[kind].filter((s) => s.subId !== subId); });
    onClose();
  };
  const del = () => Alert.alert(`Delete “${sub.name}”?`, 'It is removed from every plate template. Dishes stay in your list, and planned meals keep their dishes.', [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Delete', style: 'destructive', onPress: () => {
        update((d) => {
          for (const k of Object.keys(d.templates) as Kind[]) d.templates[k] = d.templates[k].filter((s) => s.subId !== subId);
          d.subs = d.subs.filter((s) => s.id !== subId);
          for (const x of d.dishes) x.subIds = x.subIds.filter((s) => s !== subId);
        });
        onClose();
      },
    },
  ]);
  return (
    <Sheet visible={!!subId} onClose={onClose} title={slot.label ?? sub.name} sub={`${KINDS.find((k) => k.key === kind)!.label} plate`}
      footer={<Btn title="Save" color={kindColor(kind)} disabled={!name.trim()} onPress={save} />}>
      <View style={{ paddingHorizontal: 20, gap: 12 }}>
        <Label>Name{slot.label ? ' on this plate' : ''}</Label>
        <Input value={name} onChangeText={setName} />
        <Btn title={`Remove from ${kind} plate`} kind="outline" color={C.muted} height={46} onPress={removeFromMeal} />
        {sub.custom && <Btn title="Delete subcategory" icon="trash" kind="ghost" color={C.danger} height={46} onPress={del} />}
      </View>
    </Sheet>
  );
}

// ---------------- Combos ----------------
export function Combos({ kind: kind0 }: { kind?: Kind }) {
  const { data, update } = useStore();
  const nav = useNav();
  const [kind, setKind] = useState<Kind>(kind0 ?? 'lunch');
  const [menu, setMenu] = useState<string | null>(null);
  const color = kindColor(kind);
  const list = data.combos.filter((c) => c.showFor.includes(kind))
    .sort((a, b) => (a.hidden ? 1 : 0) - (b.hidden ? 1 : 0) || (b.fav ? 1 : 0) - (a.fav ? 1 : 0));
  const mc = data.combos.find((c) => c.id === menu);
  const set = (id: string, f: (c: (typeof data.combos)[number]) => void) => update((d) => { const c = d.combos.find((x) => x.id === id); if (c) f(c); });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header>
        <TitleRow title="Combos" sub="One tap fills a plate"
          right={<IconBtn name="plus" label="New combo" onPress={() => nav.push({ name: 'comboEdit', kind })} />} />
        <MealTabs value={kind} onChange={setKind} />
      </Header>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 8, paddingBottom: 30 }}>
        {list.map((c) => {
          const healthy = comboHealthy(data, c);
          return (
            <Row key={c.id} onPress={() => nav.push({ name: 'comboEdit', id: c.id })} onLongPress={() => setMenu(c.id)}
              style={{ alignItems: 'flex-start', opacity: c.hidden ? 0.5 : 1 }}>
              <View style={{ flex: 1, gap: 6 }}>
                <T w="semibold" size={15}>{c.name}</T>
                <T size={13} color={C.muted} style={{ lineHeight: 18 }}>{itemsText(data, c.items)}</T>
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <CuisineTag id={comboCuisine(data, c.items)} />
                  <Badge text={c.preloaded ? (c.edited ? 'Preloaded · edited' : 'Preloaded') : 'Yours'} color={c.preloaded ? C.muted : color} />
                  {healthy && <Badge text="♥ Healthy" color={color} />}
                  {c.hidden && <Badge text="Hidden" color={C.danger} />}
                  {c.showFor.length > 1 && <T size={11} color={C.muted}>{mealsLabel(c.showFor)}</T>}
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Star on={c.fav} onPress={() => set(c.id, (x) => { x.fav = !x.fav; })} />
                <IconBtn name="more" label="More" glass={false} onPress={() => setMenu(c.id)} />
              </View>
            </Row>
          );
        })}
        {list.length === 0 && <Empty text="No combos for this meal yet. Tap + to make one, or use “Save as combo” on a plate." />}
      </ScrollView>
      <MenuSheet visible={!!mc} onClose={() => setMenu(null)} title={mc?.name ?? ''} sub={mc ? itemsText(data, mc.items) : ''}
        items={mc ? [
          { label: 'Edit', icon: 'edit', onPress: () => nav.push({ name: 'comboEdit', id: mc.id }) },
          { label: mc.hidden ? 'Show again' : 'Hide', icon: mc.hidden ? 'eye' : 'eyeOff', onPress: () => set(mc.id, (x) => { x.hidden = !x.hidden; }) },
          ...(mc.preloaded && mc.edited && mc.original ? [{
            label: 'Reset to original', icon: 'reset' as IconName, onPress: () => set(mc.id, (x) => {
              const o = JSON.parse(JSON.stringify(x.original));
              Object.assign(x, o);
              x.edited = false;
            }),
          }] : []),
          {
            label: 'Delete', icon: 'trash', color: C.danger, onPress: () => Alert.alert(`Delete “${mc.name}”?`, mc.preloaded ? 'Tip: you can Hide a preloaded combo instead.' : undefined, [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => update((d) => { d.combos = d.combos.filter((x) => x.id !== mc.id); }) },
            ]),
          },
        ] : []} />
    </View>
  );
}

// ---------------- Cuisines ----------------
export function Cuisines({ add }: { add?: boolean }) {
  const { data, update } = useStore();
  const [edit, setEdit] = useState<string | null>(add ? 'new' : null);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header>
        <TitleRow title="Cuisines" sub="Order here is the order of the chips"
          right={<IconBtn name="plus" label="Add cuisine" onPress={() => setEdit('new')} />} />
      </Header>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 8 }}>
        {data.cuisines.map((c, i) => {
          const n = data.dishes.filter((d) => d.cuisineIds.includes(c.id)).length;
          return (
            <Row key={c.id} onPress={() => setEdit(c.id)} style={{ paddingLeft: 8, opacity: c.hidden ? 0.5 : 1 }}>
              <Arrows onUp={i > 0 ? () => update((d) => move(d.cuisines, i, i - 1)) : undefined}
                onDown={i < data.cuisines.length - 1 ? () => update((d) => move(d.cuisines, i, i + 1)) : undefined} />
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c.color }} />
              <View style={{ flex: 1 }}>
                <T w="semibold" size={15}>{c.name}</T>
                <T size={12} color={C.muted}>{n} dishes{c.hidden ? ' · hidden from chips' : ''}</T>
              </View>
              <IconBtn name={c.hidden ? 'eyeOff' : 'eye'} label={c.hidden ? 'Show' : 'Hide'} glass={false} color={C.muted}
                onPress={() => update((d) => { d.cuisines[i].hidden = !d.cuisines[i].hidden; })} />
            </Row>
          );
        })}
        <T size={12} color={C.muted} style={{ textAlign: 'center', lineHeight: 18, marginTop: 6 }}>
          After adding a cuisine, tag dishes with it in Settings → Dishes, or type new dishes while that cuisine chip is selected.
        </T>
      </ScrollView>
      <CuisineSheet id={edit} onClose={() => setEdit(null)} />
    </View>
  );
}

function CuisineSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data, update } = useStore();
  const c = id && id !== 'new' ? data.cuisines.find((x) => x.id === id) : undefined;
  const [name, setName] = useState('');
  const [color, setColor] = useState(CUISINE_COLORS[2]);
  useEffect(() => {
    if (!id) return;
    setName(c?.name ?? '');
    const used = data.cuisines.map((x) => x.color);
    setColor(c?.color ?? CUISINE_COLORS.find((x) => !used.includes(x)) ?? CUISINE_COLORS[2]);
  }, [id]);
  const save = () => {
    update((d) => {
      if (c) Object.assign(d.cuisines.find((x) => x.id === c.id)!, { name: name.trim(), color });
      else d.cuisines.push({ id: uid('cu_'), name: name.trim(), color });
    });
    onClose();
  };
  const del = () => c && Alert.alert(`Delete “${c.name}”?`, 'Dishes keep everything else; only this cuisine tag is removed.', [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Delete', style: 'destructive', onPress: () => {
        update((d) => {
          d.cuisines = d.cuisines.filter((x) => x.id !== c.id);
          for (const x of d.dishes) x.cuisineIds = x.cuisineIds.filter((y) => y !== c.id);
          for (const r of d.recipes) if (r.cuisineId === c.id) r.cuisineId = undefined;
        });
        onClose();
      },
    },
  ]);
  return (
    <Sheet visible={!!id} onClose={onClose} title={c ? 'Edit cuisine' : 'Add cuisine'}
      footer={<Btn title={c ? 'Save' : 'Add cuisine'} disabled={!name.trim()} onPress={save} />}>
      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        <View>
          <Label>Name</Label>
          <Input value={name} onChangeText={setName} placeholder="e.g. Andhra, Italian, Chinese" />
        </View>
        <View>
          <Label>Dot colour</Label>
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            {CUISINE_COLORS.map((x) => (
              <Pressable key={x} onPress={() => setColor(x)} accessibilityLabel={`Colour ${x}`}
                style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 3, borderColor: color === x ? C.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: x }} />
              </Pressable>
            ))}
          </View>
        </View>
        {c && <Btn title="Delete cuisine" icon="trash" kind="ghost" color={C.danger} height={46} onPress={del} />}
      </View>
    </Sheet>
  );
}

// ---------------- Dishes ----------------
export function Dishes() {
  const { data } = useStore();
  const [q, setQ] = useState('');
  const [sub, setSub] = useState('all');
  const [edit, setEdit] = useState<string | null>(null);
  const list = data.dishes.filter((d) => (sub === 'all' || d.subIds.includes(sub)) && (!q.trim() || matches(d.name, q))).sort(byName);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header>
        <TitleRow title="Dishes" sub={`${data.dishes.length} in your list`} right={<IconBtn name="plus" label="New dish" onPress={() => setEdit('new')} />} />
        <Input icon="search" value={q} onChangeText={setQ} placeholder="Search dishes" />
        <ChipRow>
          <Chip label="All" on={sub === 'all'} onPress={() => setSub('all')} />
          {data.subs.map((s) => <Chip key={s.id} label={subLabel(data, s.id)} on={sub === s.id} onPress={() => setSub(s.id)} />)}
        </ChipRow>
      </Header>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 30 }}>
        {list.map((d) => (
          <Pressable key={d.id} onPress={() => setEdit(d.id)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line, opacity: pressed ? 0.6 : 1 })}>
            <View style={{ flex: 1, gap: 2 }}>
              <T w="medium" size={15}>{d.name}{d.healthy ? <T w="semibold" size={13} color={C.main}>  ♥</T> : null}</T>
              <T size={12} color={C.muted} numberOfLines={1}>{d.subIds.map((s) => subLabel(data, s)).join(', ')}{d.tags?.length ? ` · ${d.tags.join(', ')}` : ''}</T>
            </View>
            <CuisineTag id={d.cuisineIds[0]} />
            {d.fav && <Icon name="star" size={14} color={C.main} fill={C.main} />}
          </Pressable>
        ))}
        {list.length === 0 && <Empty text="No dishes match." />}
      </ScrollView>
      <DishSheet id={edit} onClose={() => setEdit(null)} defaultSub={sub === 'all' ? undefined : sub} />
    </View>
  );
}

function DishSheet({ id, onClose, defaultSub }: { id: string | null; onClose: () => void; defaultSub?: string }) {
  const { data, update } = useStore();
  const ex = id && id !== 'new' ? data.dishes.find((d) => d.id === id) : undefined;
  const [d, setD] = useState<Dish>({ id: '', name: '', subIds: [], cuisineIds: [] });
  useEffect(() => {
    if (!id) return;
    setD(ex ? JSON.parse(JSON.stringify(ex)) : { id: uid('d_'), name: '', subIds: defaultSub ? [defaultSub] : [], cuisineIds: [] });
  }, [id]);
  const tog = <K extends 'subIds' | 'cuisineIds'>(k: K, v: string) =>
    setD((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  const togTag = (t: SnackTag) => setD((x) => {
    const tags = x.tags ?? [];
    return { ...x, tags: tags.includes(t) ? tags.filter((y) => y !== t) : [...tags, t] };
  });
  const save = () => {
    update((data2) => {
      const clean = { ...d, name: d.name.trim() };
      const i = data2.dishes.findIndex((x) => x.id === d.id);
      if (i >= 0) data2.dishes[i] = clean;
      else data2.dishes.push(clean);
    });
    onClose();
  };
  const usedIn = ex ? data.combos.filter((c) => c.items.some((i) => i.dishId === ex.id)).length : 0;
  const del = () => ex && Alert.alert(`Delete “${ex.name}”?`, `It is removed from your dish list${usedIn ? `, from ${usedIn} combo${usedIn > 1 ? 's' : ''}` : ''} and from planned meals.`, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Delete', style: 'destructive', onPress: () => {
        update((x) => {
          x.dishes = x.dishes.filter((y) => y.id !== ex.id);
          for (const c of x.combos) c.items = c.items.filter((i) => i.dishId !== ex.id);
          for (const day of Object.values(x.plan)) for (const m of Object.values(day ?? {})) if (m) m.items = m.items.filter((i) => i.dishId !== ex.id);
          for (const r of x.recipes) if (r.dishId === ex.id) r.dishId = undefined;
        });
        onClose();
      },
    },
  ]);
  return (
    <Sheet visible={!!id} onClose={onClose} title={ex ? 'Edit dish' : 'New dish'} tall
      footer={<Btn title="Save dish" disabled={!d.name.trim() || !d.subIds.length} onPress={save} />}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, gap: 16, paddingBottom: 10 }}>
        <View>
          <Label>Name</Label>
          <Input value={d.name} onChangeText={(t) => setD((x) => ({ ...x, name: t }))} placeholder="Dish name" />
        </View>
        <View>
          <Label>Subcategories (where it can go on a plate)</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {data.subs.map((s) => <Chip key={s.id} label={subLabel(data, s.id)} on={d.subIds.includes(s.id)} color={s.id === 'snack' ? C.snack : C.main} onPress={() => tog('subIds', s.id)} />)}
          </View>
        </View>
        <View>
          <Label>Cuisine</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {data.cuisines.map((c) => <Chip key={c.id} label={c.name} dot={c.color} on={d.cuisineIds.includes(c.id)} onPress={() => tog('cuisineIds', c.id)} />)}
          </View>
        </View>
        {d.subIds.includes('snack') && (
          <View>
            <Label>Snack type</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {(['Fruit', 'Chaat', 'Drink'] as SnackTag[]).map((t) => <Chip key={t} label={t} color={C.snack} on={!!d.tags?.includes(t)} onPress={() => togTag(t)} />)}
            </View>
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T w="medium" size={15} style={{ flex: 1 }}>♥ Healthy</T>
          <Toggle on={!!d.healthy} onChange={(v) => setD((x) => ({ ...x, healthy: v }))} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T w="medium" size={15} style={{ flex: 1 }}>Favourite</T>
          <Toggle on={!!d.fav} onChange={(v) => setD((x) => ({ ...x, fav: v }))} />
        </View>
        {ex && <Btn title="Delete dish" icon="trash" kind="ghost" color={C.danger} height={46} onPress={del} />}
      </ScrollView>
    </Sheet>
  );
}

// ---------------- Backup ----------------
export function Backup() {
  const { data, replace } = useStore();
  const [text, setText] = useState('');
  const planned = Object.values(data.plan).reduce((n, d) => n + Object.values(d ?? {}).filter((m) => m && m.items.length).length, 0);
  const exportData = () => {
    Share.share({ title: 'Meal Planner backup', message: JSON.stringify(data) }).catch(() => {});
  };
  const restore = () => {
    let parsed: unknown;
    try { parsed = JSON.parse(text.trim()); } catch { Alert.alert('Not a backup', 'That text is not valid backup data.'); return; }
    if (!isAppData(parsed)) { Alert.alert('Not a backup', 'That text does not look like a Meal Planner backup.'); return; }
    Alert.alert('Replace all data?', 'Everything in the app is replaced with the backup.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Restore', style: 'destructive', onPress: () => { replace(parsed as never); setText(''); Alert.alert('Restored', 'Your backup is loaded.'); } },
    ]);
  };
  const reset = () => Alert.alert('Reset everything?', 'All your plans, recipes, combos and dish changes are deleted and the starter data comes back. Export a backup first if you might want it.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Reset', style: 'destructive', onPress: () => replace(buildSeed()) },
  ]);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header><TitleRow title="Backup & restore" sub="Your data lives only on this phone" /></Header>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 14, gap: 14, paddingBottom: 40 }}>
        <Row>
          <T size={14} color={C.muted} style={{ flex: 1, lineHeight: 20 }}>
            {planned} planned meals · {data.recipes.length} recipes · {data.combos.length} combos · {data.dishes.length} dishes
          </T>
        </Row>
        <View>
          <Label>Export</Label>
          <T size={13} color={C.muted} style={{ lineHeight: 19, marginBottom: 10 }}>
            Shares all your data as text. Save it somewhere safe, e.g. send it to yourself on WhatsApp or save it in Google Keep.
          </T>
          <Btn title="Export backup" icon="ext" onPress={exportData} />
        </View>
        <View>
          <Label>Restore</Label>
          <Input multiline value={text} onChangeText={setText} placeholder="Paste backup text here" boxStyle={{ minHeight: 110, maxHeight: 200 }} />
          <Btn title="Restore from pasted text" kind="outline" color={C.main} style={{ marginTop: 10 }} disabled={!text.trim()} onPress={restore} />
        </View>
        <View style={{ marginTop: 10 }}>
          <Label>Start over</Label>
          <Btn title="Reset to starter data" icon="reset" kind="ghost" color={C.danger} onPress={reset} />
        </View>
      </ScrollView>
    </View>
  );
}
