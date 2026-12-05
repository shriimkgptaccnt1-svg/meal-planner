import React, { useState } from 'react';
import { Alert, Image, Linking, Pressable, ScrollView, View } from 'react-native';
import { Icon } from '../icons';
import { byName, matches, scaleQty, subName, youtubeId } from '../logic';
import { useNav } from '../nav';
import { uid, useStore } from '../store';
import { C } from '../theme';
import { Ingredient, Recipe, RecipeLink } from '../types';
import { Btn, Check, CuisineChips, CuisineTag, Empty, Header, IconBtn, Input, Label, Row, Sheet, T, TitleRow } from '../ui';

const A = C.snack; // recipe accent

export function RecipeList() {
  const { data } = useStore();
  const nav = useNav();
  const [q, setQ] = useState('');
  const [cuisine, setCuisine] = useState('all');
  const list = data.recipes
    .filter((r) => (cuisine === 'all' || r.cuisineId === cuisine) && (!q.trim() || matches(r.name, q)))
    .sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || byName(a, b));
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header>
        <TitleRow back={false} title="Recipes" size={26} sub={`${data.recipes.length} saved`}
          right={<IconBtn name="plus" label="New recipe" onPress={() => nav.push({ name: 'recipeEdit' })} />} />
        <Input icon="search" value={q} onChangeText={setQ} placeholder="Search recipes" />
        <CuisineChips value={cuisine} onChange={setCuisine} />
      </Header>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 8 }}>
        {list.map((r) => {
          const dish = data.dishes.find((d) => d.id === r.dishId);
          return (
            <Row key={r.id} onPress={() => nav.push({ name: 'recipe', id: r.id })}>
              <View style={{ flex: 1, gap: 5 }}>
                <T w="semibold" size={16}>{r.name}</T>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <CuisineTag id={r.cuisineId} />
                  {!!r.timeMins && <T size={12} color={C.muted}>{r.timeMins} min</T>}
                  {r.links.length > 0 && <T size={12} color={C.muted}>{r.links.length} video{r.links.length > 1 ? 's' : ''}</T>}
                  {dish && dish.name.toLowerCase() !== r.name.toLowerCase() && <T size={12} color={C.muted}>· {dish.name}</T>}
                </View>
              </View>
              {r.fav && <Icon name="star" size={16} color={C.main} fill={C.main} />}
              <Icon name="right" size={18} color={C.muted} />
            </Row>
          );
        })}
        {list.length === 0 && <Empty text={data.recipes.length ? 'No recipes match.' : 'No recipes yet. Tap + to save your first one, with ingredients, steps and YouTube links.'} />}
      </ScrollView>
    </View>
  );
}

function Meta({ icon, text, onPress, color = C.muted }: { icon: 'clock' | 'people' | 'star'; text: string; onPress?: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <Icon name={icon} size={15} color={color} fill={icon === 'star' && color !== C.muted ? color : 'none'} />
      <T size={13} color={color}>{text}</T>
    </Pressable>
  );
}

export function VideoCard({ link }: { link: RecipeLink }) {
  const id = youtubeId(link.url);
  const [failed, setFailed] = useState(false);
  const open = () => Linking.openURL(link.url).catch(() => Alert.alert('Could not open the link', link.url));
  const isYT = /youtu/.test(link.url);
  return (
    <Pressable onPress={open} style={({ pressed }) => ({ borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: C.surf, opacity: pressed ? 0.8 : 1 })}>
      {isYT && (
        <View style={{ height: 170, backgroundColor: '#2A1F12', alignItems: 'center', justifyContent: 'center' }}>
          {id && !failed && (
            <Image source={{ uri: `https://img.youtube.com/vi/${id}/hqdefault.jpg` }} onError={() => setFailed(true)}
              style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} resizeMode="cover" />
          )}
          <View style={{ width: 56, height: 40, borderRadius: 12, backgroundColor: '#FF3D3D', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="play" size={18} color="#FFFFFF" fill="#FFFFFF" width={0} />
          </View>
        </View>
      )}
      <View style={{ padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {!isYT && <Icon name="link" size={18} color={A} />}
        <View style={{ flex: 1, gap: 2 }}>
          <T w="semibold" size={14}>{link.title || link.url}</T>
          <T size={12} color={C.muted} numberOfLines={1}>{isYT ? 'YouTube · opens in the YouTube app' : link.url}</T>
        </View>
        <Icon name="ext" size={18} color={C.muted} />
      </View>
    </Pressable>
  );
}

export function RecipeDetail({ id }: { id: string }) {
  const { data, update } = useStore();
  const nav = useNav();
  const r = data.recipes.find((x) => x.id === id);
  const [tab, setTab] = useState<'ing' | 'steps' | 'videos'>('ing');
  const [serves, setServes] = useState(r?.serves ?? 2);
  if (!r) return <View style={{ flex: 1, backgroundColor: C.bg }}><Header><TitleRow title="Recipe" /></Header><Empty text="This recipe was deleted." /></View>;
  const dish = data.dishes.find((d) => d.id === r.dishId);
  const base = r.serves ?? 0;
  const factor = base > 0 ? serves / base : 1;
  const set = (f: (x: Recipe) => void) => update((d) => { const x = d.recipes.find((y) => y.id === id); if (x) f(x); });
  const missing = r.ingredients.filter((i) => !i.have);

  const addMissing = () => {
    if (!missing.length) { Alert.alert('Nothing missing', 'Every ingredient is ticked as “have”.'); return; }
    update((d) => {
      for (const i of missing) {
        const name = [scaleQty(i.qty, factor), i.name].filter(Boolean).join(' ').trim();
        if (!d.groceries.some((g) => !g.done && g.name.toLowerCase() === name.toLowerCase())) d.groceries.push({ id: uid('g_'), name });
      }
    });
    Alert.alert('Added to groceries', `${missing.length} item${missing.length > 1 ? 's' : ''} added.`);
  };

  const tabs: [typeof tab, string][] = [['ing', 'Ingredients'], ['steps', `Steps (${r.steps.length})`], ['videos', `Videos (${r.links.length})`]];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header>
        <TitleRow title={r.name} right={<IconBtn name="edit" label="Edit recipe" onPress={() => nav.push({ name: 'recipeEdit', id })} />} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <CuisineTag id={r.cuisineId} />
          {dish && <T size={12} color={C.muted}>Linked to dish · {dish.name} ({subName(data, dish.subIds[0])})</T>}
        </View>
      </Header>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 14, gap: 12, paddingBottom: 32 }}>
        <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
          {!!r.timeMins && <Meta icon="clock" text={`${r.timeMins} min`} />}
          {!!r.serves && <Meta icon="people" text={`Serves ${r.serves}`} />}
          <Meta icon="star" text={r.fav ? 'Favourite' : 'Add to favourites'} color={r.fav ? C.main : C.muted} onPress={() => set((x) => { x.fav = !x.fav; })} />
        </View>
        <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.line }}>
          {tabs.map(([k, l]) => (
            <Pressable key={k} onPress={() => setTab(k)} style={{ flex: 1, height: 42, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: tab === k ? A : 'transparent' }}>
              <T w={tab === k ? 'semibold' : 'medium'} size={14} color={tab === k ? C.ink : C.muted}>{l}</T>
            </Pressable>
          ))}
        </View>

        {tab === 'ing' && (
          <View style={{ gap: 4 }}>
            {base > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <T size={13} color={C.muted}>Servings</T>
                <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.surf, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 2 }}>
                  <Pressable onPress={() => setServes((s) => Math.max(1, s - 1))} style={{ width: 40, height: 36, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Fewer servings"><T size={18}>−</T></Pressable>
                  <T w="semibold" size={15} style={{ minWidth: 24, textAlign: 'center' }}>{serves}</T>
                  <Pressable onPress={() => setServes((s) => s + 1)} style={{ width: 40, height: 36, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="More servings"><T size={18}>+</T></Pressable>
                </View>
              </View>
            )}
            {r.ingredients.map((i, idx) => (
              <Pressable key={idx} onPress={() => set((x) => { x.ingredients[idx].have = !x.ingredients[idx].have; })}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
                <Check on={!!i.have} />
                <T size={15} color={i.have ? C.muted : C.ink} style={[{ flex: 1 }, i.have ? { textDecorationLine: 'line-through' } : null]}>{i.name}</T>
                <T size={14} color={C.muted}>{scaleQty(i.qty, factor)}</T>
              </Pressable>
            ))}
            {r.ingredients.length === 0 && <Empty text="No ingredients yet. Tap the pencil to add some." />}
            {r.ingredients.length > 0 && (
              <View style={{ marginTop: 10, gap: 6 }}>
                <Btn title="Add missing to groceries" icon="cart" kind="outline" color={A} height={46} onPress={addMissing} />
                <T size={12} color={C.muted} style={{ textAlign: 'center' }}>Tick what you already have. The rest goes to Groceries.</T>
              </View>
            )}
          </View>
        )}

        {tab === 'steps' && (
          <View style={{ gap: 10 }}>
            {r.steps.map((s, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: A + '26', alignItems: 'center', justifyContent: 'center' }}>
                  <T w="semibold" size={13} color={A}>{i + 1}</T>
                </View>
                <T size={15} style={{ flex: 1, lineHeight: 22, paddingTop: 3 }}>{s}</T>
              </View>
            ))}
            {r.steps.length === 0 && <Empty text="No steps yet." />}
          </View>
        )}

        {tab === 'videos' && (
          <View style={{ gap: 10 }}>
            {r.links.map((l, i) => <VideoCard key={i} link={l} />)}
            {r.links.length === 0 && <Empty text="No videos or links yet. Edit the recipe to paste a YouTube link." />}
          </View>
        )}

        {!!r.notes.trim() && (
          <View style={{ gap: 6, marginTop: 6 }}>
            <Label>My notes</Label>
            <View style={{ backgroundColor: C.surf, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14 }}>
              <T size={14} style={{ lineHeight: 21 }}>{r.notes}</T>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function DishLinkSheet({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (id: string | undefined) => void }) {
  const { data } = useStore();
  const [q, setQ] = useState('');
  const list = data.dishes.filter((d) => !q.trim() || matches(d.name, q)).sort(byName).slice(0, 80);
  return (
    <Sheet visible={visible} onClose={onClose} title="Link to a dish" sub="The recipe shows up for that dish" tall>
      <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
        <Input icon="search" value={q} onChangeText={setQ} placeholder={`Search ${data.dishes.length} dishes`} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}>
        <Pressable onPress={() => { onPick(undefined); onClose(); }} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
          <T w="medium" size={15} color={C.muted}>No linked dish</T>
        </Pressable>
        {list.map((d) => (
          <Pressable key={d.id} onPress={() => { onPick(d.id); onClose(); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <T w="medium" size={15} style={{ flex: 1 }}>{d.name}</T>
            <T size={12} color={C.muted}>{subName(data, d.subIds[0])}</T>
            <CuisineTag id={d.cuisineIds[0]} />
          </Pressable>
        ))}
      </ScrollView>
    </Sheet>
  );
}

export function RecipeEdit({ id, dishId }: { id?: string; dishId?: string }) {
  const { data, update } = useStore();
  const nav = useNav();
  const existing = id ? data.recipes.find((r) => r.id === id) : undefined;
  const [r, setR] = useState<Recipe>(() => existing ? JSON.parse(JSON.stringify(existing)) : {
    id: uid('r_'), name: '', dishId, cuisineId: undefined, ingredients: [{ name: '', qty: '' }], steps: [''], links: [], notes: '',
  });
  const [linkOpen, setLinkOpen] = useState(false);
  const set = (p: Partial<Recipe>) => setR((x) => ({ ...x, ...p }));
  const dish = data.dishes.find((d) => d.id === r.dishId);

  const save = () => {
    const clean: Recipe = {
      ...r,
      name: r.name.trim(),
      ingredients: r.ingredients.filter((i) => i.name.trim()).map((i) => ({ ...i, name: i.name.trim(), qty: i.qty.trim() })),
      steps: r.steps.map((s) => s.trim()).filter(Boolean),
      links: r.links.filter((l) => l.url.trim()).map((l) => ({ url: l.url.trim(), title: l.title.trim() })),
    };
    update((d) => {
      const i = d.recipes.findIndex((x) => x.id === clean.id);
      if (i >= 0) d.recipes[i] = clean;
      else d.recipes.push(clean);
    });
    if (existing) nav.pop();
    else nav.replace({ name: 'recipe', id: clean.id });
  };

  const del = () => Alert.alert('Delete recipe?', r.name, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => { update((d) => { d.recipes = d.recipes.filter((x) => x.id !== r.id); }); nav.pop(); nav.pop(); } },
  ]);

  const updIng = (i: number, p: Partial<Ingredient>) => set({ ingredients: r.ingredients.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const updLink = (i: number, p: Partial<RecipeLink>) => set({ links: r.links.map((x, j) => (j === i ? { ...x, ...p } : x)) });

  const smallX = (onPress: () => void, label: string) => (
    <Pressable onPress={onPress} hitSlop={6} accessibilityLabel={label} style={{ width: 36, height: 46, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="x" size={16} color={C.muted} />
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header>
        <TitleRow title={existing ? 'Edit recipe' : 'New recipe'} />
      </Header>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 14, gap: 18, paddingBottom: 60 }}>
        <View>
          <Label>Name</Label>
          <Input value={r.name} onChangeText={(t) => set({ name: t })} placeholder="e.g. Vatha kuzhambu" />
        </View>
        <View>
          <Label>Cuisine</Label>
          <CuisineChips value={r.cuisineId ?? 'all'} onChange={(c) => set({ cuisineId: c === 'all' ? undefined : c })} />
        </View>
        <View>
          <Label>Linked dish</Label>
          <Row onPress={() => setLinkOpen(true)}>
            <T size={15} color={dish ? C.ink : C.muted} style={{ flex: 1 }}>{dish ? dish.name : 'None · tap to link a dish'}</T>
            <Icon name="right" size={18} color={C.muted} />
          </Row>
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Label>Time (min)</Label>
            <Input value={r.timeMins ? String(r.timeMins) : ''} keyboardType="number-pad" placeholder="30"
              onChangeText={(t) => set({ timeMins: Number(t.replace(/\D/g, '')) || undefined })} />
          </View>
          <View style={{ flex: 1 }}>
            <Label>Serves</Label>
            <Input value={r.serves ? String(r.serves) : ''} keyboardType="number-pad" placeholder="2"
              onChangeText={(t) => set({ serves: Number(t.replace(/\D/g, '')) || undefined })} />
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Label style={{ marginBottom: 0 }}>Ingredients</Label>
          {r.ingredients.map((ing, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Input boxStyle={{ flex: 2 }} value={ing.name} onChangeText={(t) => updIng(i, { name: t })} placeholder="Ingredient" />
              <Input boxStyle={{ flex: 1 }} value={ing.qty} onChangeText={(t) => updIng(i, { qty: t })} placeholder="Qty" />
              {smallX(() => set({ ingredients: r.ingredients.filter((_, j) => j !== i) }), 'Remove ingredient')}
            </View>
          ))}
          <Btn title="Add ingredient" icon="plus" kind="outline" color={A} height={44} onPress={() => set({ ingredients: [...r.ingredients, { name: '', qty: '' }] })} />
        </View>

        <View style={{ gap: 8 }}>
          <Label style={{ marginBottom: 0 }}>Steps</Label>
          {r.steps.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
              <T w="semibold" size={14} color={A} style={{ width: 20, paddingTop: 14 }}>{i + 1}.</T>
              <Input boxStyle={{ flex: 1 }} multiline value={s} onChangeText={(t) => set({ steps: r.steps.map((x, j) => (j === i ? t : x)) })} placeholder="Describe this step" />
              {smallX(() => set({ steps: r.steps.filter((_, j) => j !== i) }), 'Remove step')}
            </View>
          ))}
          <Btn title="Add step" icon="plus" kind="outline" color={A} height={44} onPress={() => set({ steps: [...r.steps, ''] })} />
        </View>

        <View style={{ gap: 8 }}>
          <Label style={{ marginBottom: 0 }}>YouTube & other links</Label>
          {r.links.map((l, i) => (
            <View key={i} style={{ gap: 6, backgroundColor: C.surf, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Input boxStyle={{ flex: 1 }} value={l.url} onChangeText={(t) => updLink(i, { url: t })} placeholder="Paste a link, e.g. https://youtu.be/…" autoCapitalize="none" keyboardType="url" />
                {smallX(() => set({ links: r.links.filter((_, j) => j !== i) }), 'Remove link')}
              </View>
              <Input value={l.title} onChangeText={(t) => updLink(i, { title: t })} placeholder="Title (optional)" />
            </View>
          ))}
          <Btn title="Add link" icon="link" kind="outline" color={A} height={44} onPress={() => set({ links: [...r.links, { url: '', title: '' }] })} />
        </View>

        <View>
          <Label>Notes</Label>
          <Input multiline value={r.notes} onChangeText={(t) => set({ notes: t })} placeholder="Tips for next time…" boxStyle={{ minHeight: 96 }} />
        </View>

        <Btn title={existing ? 'Save recipe' : 'Create recipe'} color={C.main} disabled={!r.name.trim()} onPress={save} />
        {existing && <Btn title="Delete recipe" icon="trash" kind="ghost" color={C.danger} onPress={del} />}
      </ScrollView>
      <DishLinkSheet visible={linkOpen} onClose={() => setLinkOpen(false)} onPick={(d) => {
        const dd = data.dishes.find((x) => x.id === d);
        setR((x) => ({ ...x, dishId: d, name: x.name || dd?.name || '', cuisineId: x.cuisineId ?? dd?.cuisineIds[0] }));
      }} />
    </View>
  );
}

