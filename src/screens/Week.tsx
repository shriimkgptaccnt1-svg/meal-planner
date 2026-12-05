import React, { useMemo, useRef, useState } from 'react';
import { Alert, PanResponder, Pressable, ScrollView, View } from 'react-native';
import { Icon } from '../icons';
import {
  addDays, DAY_SHORT, dateKey, isPlanned, relWeek, startOfWeek, todayKey, weekDays, weekLabel,
} from '../logic';
import { useNav } from '../nav';
import { useStore } from '../store';
import { C } from '../theme';
import { MEALS, MealKey } from '../types';
import { glow, Header, IconBtn, T } from '../ui';

// Remember the shown week while the app is open.
let shownMonday: Date | null = null;

export function MealBox({ meal, filled, size = 'md' }: { meal: MealKey; filled: boolean; size?: 'md' | 'sm' }) {
  const info = MEALS.find((m) => m.key === meal)!;
  const c = info.kind === 'snacks' ? C.snack : C.main;
  const w = size === 'md' ? 34 : 28;
  return (
    <View style={[{
      width: w, height: 26, borderRadius: 8, borderWidth: 2, borderColor: c, alignItems: 'center', justifyContent: 'center',
      backgroundColor: filled ? c : 'transparent',
    }, filled ? glow(c, 12) : null]}>
      <T w="semibold" size={11} color={filled ? C.dark : c}>{info.short}</T>
    </View>
  );
}

export default function Week() {
  const { data, update } = useStore();
  const nav = useNav();
  const [monday, setMonday] = useState<Date>(() => shownMonday ?? startOfWeek(new Date()));
  shownMonday = monday;
  const days = weekDays(monday);
  const today = todayKey();
  const go = (n: number) => setMonday((m) => addDays(m, 7 * n));

  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderRelease: (_, g) => {
      if (g.dx < -60) setMonday((m) => addDays(m, 7));
      else if (g.dx > 60) setMonday((m) => addDays(m, -7));
    },
  })).current;

  const count = useMemo(
    () => days.reduce((n, d) => n + MEALS.filter((m) => isPlanned(data, dateKey(d), m.key)).length, 0),
    [data, monday],
  );

  const copyLastWeek = () => {
    const prev = weekDays(addDays(monday, -7));
    const any = prev.some((d) => MEALS.some((m) => isPlanned(data, dateKey(d), m.key)));
    if (!any) {
      Alert.alert('Nothing to copy', 'The week before this one has no meals planned.');
      return;
    }
    Alert.alert('Copy last week?', 'Meals from the previous week fill in the empty meals of this week. Meals you already planned stay as they are.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Copy', onPress: () => update((d) => {
          prev.forEach((p, i) => {
            const src = d.plan[dateKey(p)];
            if (!src) return;
            const key = dateKey(days[i]);
            const dst = (d.plan[key] = d.plan[key] ?? {});
            for (const m of MEALS) {
              const s = src[m.key];
              if (s?.items.length && !dst[m.key]?.items.length) dst[m.key] = { items: s.items.map((x) => ({ ...x })) };
            }
          });
        }),
      },
    ]);
  };

  const isThisWeek = dateKey(monday) === dateKey(startOfWeek(new Date()));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }} {...pan.panHandlers}>
      <Header>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T w="head" size={26} style={{ letterSpacing: -0.5 }}>Meal Planner</T>
          <IconBtn name="copy" label="Copy last week" onPress={copyLastWeek} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.glass, borderWidth: 1, borderColor: C.gline, borderRadius: 14, padding: 4 }}>
          <IconBtn name="left" label="Previous week" glass={false} onPress={() => go(-1)} />
          <Pressable style={{ flex: 1, alignItems: 'center' }} onPress={() => setMonday(startOfWeek(new Date()))} accessibilityLabel="Go to this week">
            <T w="semibold" size={12} color={isThisWeek ? C.main : C.muted}>{relWeek(monday)}</T>
            <T w="semibold" size={15}>{weekLabel(monday)}</T>
          </Pressable>
          <IconBtn name="right" label="Next week" glass={false} onPress={() => go(1)} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T size={13} color={C.muted}><T w="semibold" size={13}>{count} of 42</T> meals planned</T>
          <View style={{ flex: 1, height: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 3 }}>
            <View style={[{ width: `${(count / 42) * 100}%`, height: 6, backgroundColor: C.main, borderRadius: 3 }, count ? glow(C.main, 10) : null]} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {[[C.main, 'Main meals'], [C.snack, 'Snacks']].map(([c, t]) => (
            <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={[{ width: 10, height: 10, borderRadius: 3, backgroundColor: c }, glow(c, 8)]} />
              <T size={12} color={C.muted}>{t}</T>
            </View>
          ))}
        </View>
      </Header>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 6, paddingBottom: 16 }}>
        {days.map((d) => {
          const key = dateKey(d);
          const isToday = key === today;
          const n = MEALS.filter((m) => isPlanned(data, key, m.key)).length;
          return (
            <Pressable key={key} onPress={() => nav.push({ name: 'day', date: key })}
              style={({ pressed }) => ({
                flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surf, borderRadius: 16,
                borderWidth: isToday ? 2 : 1, borderColor: isToday ? C.main : C.line,
                paddingVertical: isToday ? 9 : 10, paddingHorizontal: isToday ? 11 : 12, opacity: pressed ? 0.8 : 1,
              })}>
              <View style={{ width: 44, alignItems: 'center' }}>
                <T w="medium" size={12} color={isToday ? C.main : C.muted}>{DAY_SHORT[d.getDay()]}</T>
                <T w="semibold" size={20}>{d.getDate()}</T>
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {MEALS.map((m) => <MealBox key={m.key} meal={m.key} filled={isPlanned(data, key, m.key)} />)}
                </View>
                <T size={12} color={C.muted}>{n === 0 ? 'No meals yet' : `${n} of 6 planned`}{isToday ? ' · Today' : ''}</T>
              </View>
              <Icon name="right" size={18} color={C.muted} />
            </Pressable>
          );
        })}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingTop: 6 }}>
          <Icon name="left" size={14} color={C.muted} />
          <T size={12} color={C.muted}>Swipe to change week</T>
          <Icon name="right" size={14} color={C.muted} />
        </View>
      </ScrollView>
    </View>
  );
}
