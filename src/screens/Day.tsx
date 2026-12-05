import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { Icon } from '../icons';
import { addDays, DAY_LONG, DAY_SHORT, dateKey, fmtShort, isPlanned, itemsText, parseKey, startOfWeek, todayKey, weekDays } from '../logic';
import { useNav } from '../nav';
import { useStore } from '../store';
import { C } from '../theme';
import { MEALS, MealKey, mealInfo } from '../types';
import { Header, MenuSheet, T, TitleRow } from '../ui';
import { CopySheet, SaveComboSheet } from './sheets';

export default function Day({ date }: { date: string }) {
  const { data, update } = useStore();
  const nav = useNav();
  const [day, setDay] = useState(date);
  const [menu, setMenu] = useState<MealKey | null>(null);
  const [saveFor, setSaveFor] = useState<MealKey | null>(null);
  const [copyFor, setCopyFor] = useState<MealKey | null>(null);
  const d = parseKey(day);
  const today = todayKey();
  const n = MEALS.filter((m) => isPlanned(data, day, m.key)).length;
  const days = weekDays(startOfWeek(d));

  const clear = (meal: MealKey) => {
    Alert.alert(`Clear ${mealInfo(meal).label.toLowerCase()}?`, 'The dishes are removed from this meal.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear', style: 'destructive', onPress: () => update((x) => {
          if (x.plan[day]) delete x.plan[day][meal];
        }),
      },
    ]);
  };

  const menuMeal = menu ? mealInfo(menu) : null;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header>
        <TitleRow title={DAY_LONG[d.getDay()]} sub={`${fmtShort(d)}${day === today ? ' · Today' : ''} · ${n} of 6 planned`} />
        <View style={{ flexDirection: 'row', gap: 5 }}>
          {days.map((x) => {
            const k = dateKey(x);
            const on = k === day;
            const isT = k === today;
            return (
              <Pressable key={k} onPress={() => setDay(k)} accessibilityLabel={`${DAY_LONG[x.getDay()]} ${x.getDate()}`}
                style={{
                  flex: 1, height: 52, borderRadius: 12, borderWidth: on || isT ? 1.5 : 1,
                  borderColor: on ? C.main : isT ? C.main + '99' : C.gline,
                  backgroundColor: on ? C.main : C.glass, alignItems: 'center', justifyContent: 'center', gap: 1,
                }}>
                <T w="medium" size={11} color={on ? C.dark : C.ink}>{DAY_SHORT[x.getDay()]}</T>
                <T w="semibold" size={16} color={on ? C.dark : C.ink}>{x.getDate()}</T>
              </Pressable>
            );
          })}
        </View>
      </Header>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 8 }}>
        {MEALS.map((m) => {
          const c = m.kind === 'snacks' ? C.snack : C.main;
          const items = data.plan[day]?.[m.key]?.items ?? [];
          const top = (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T w="semibold" size={12} color={c} style={{ letterSpacing: 0.6, textTransform: 'uppercase' }}>{m.label}</T>
              <T size={12} color={C.muted}>{m.time}</T>
            </View>
          );
          const open = () => nav.push({ name: 'plate', date: day, meal: m.key });
          if (items.length) {
            return (
              <Pressable key={m.key} onPress={open} onLongPress={() => setMenu(m.key)} delayLongPress={350}
                style={({ pressed }) => ({ backgroundColor: C.surf, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, gap: 4, opacity: pressed ? 0.8 : 1 })}>
                {top}
                <T w="medium" size={15} style={{ lineHeight: 20 }}>{itemsText(data, items)}</T>
              </Pressable>
            );
          }
          return (
            <Pressable key={m.key} onPress={open}
              style={({ pressed }) => ({ borderWidth: 2, borderColor: c, borderRadius: 14, paddingVertical: 9, paddingHorizontal: 13, gap: 4, opacity: pressed ? 0.7 : 1 })}>
              {top}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="plus" size={16} color={c} />
                <T w="medium" size={15} color={c}>Build {m.label.toLowerCase()} plate</T>
              </View>
            </Pressable>
          );
        })}
        <T size={12} color={C.muted} style={{ textAlign: 'center', marginTop: 6 }}>Tip: long-press a planned meal for more options</T>
      </ScrollView>

      <MenuSheet visible={!!menu} onClose={() => setMenu(null)}
        title={menuMeal ? `${DAY_LONG[d.getDay()]} ${menuMeal.label.toLowerCase()}` : ''}
        sub={menu ? itemsText(data, data.plan[day]?.[menu]?.items ?? []) : ''}
        items={menu ? [
          { label: 'Save as combo', icon: 'star', onPress: () => setSaveFor(menu) },
          { label: 'Edit plate', icon: 'edit', onPress: () => nav.push({ name: 'plate', date: day, meal: menu }) },
          { label: 'Copy to another day', icon: 'copy', onPress: () => setCopyFor(menu) },
          { label: 'Clear', icon: 'trash', color: C.danger, onPress: () => clear(menu) },
        ] : []} />

      {saveFor && (
        <SaveComboSheet visible onClose={() => setSaveFor(null)} kind={mealInfo(saveFor).kind}
          items={data.plan[day]?.[saveFor]?.items ?? []} />
      )}
      {copyFor && (
        <CopySheet visible onClose={() => setCopyFor(null)} fromDay={day} meal={copyFor} />
      )}
    </View>
  );
}

export const nextDays = (from: string, n: number) => Array.from({ length: n }, (_, i) => dateKey(addDays(parseKey(from), i)));
