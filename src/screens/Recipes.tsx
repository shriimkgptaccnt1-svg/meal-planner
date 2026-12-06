import React, { useState } from 'react';
import { Alert, Image, Linking, Pressable, ScrollView, View } from 'react-native';
import { Icon } from '../icons';
import { scaleQty, subLabel, youtubeId } from '../logic';
import { useNav } from '../nav';
import { uid, useStore } from '../store';
import { C } from '../theme';
import { Recipe, RecipeLink } from '../types';
import { Btn, Check, CuisineTag, Empty, Header, IconBtn, Label, T, TitleRow } from '../ui';

const A = C.snack; // recipe accent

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
        <TitleRow title={r.name} right={<IconBtn name="edit" label="Edit recipe" onPress={() => nav.push({ name: 'dishEdit', dishId: r.dishId })} />} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <CuisineTag id={r.cuisineId} />
          {dish && <T size={12} color={C.muted}>Linked to dish · {dish.name} ({dish.subIds.map((x) => subLabel(data, x)).join(', ')})</T>}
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
