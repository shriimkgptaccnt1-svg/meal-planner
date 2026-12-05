import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { Icon } from '../icons';
import { uid, useStore } from '../store';
import { C } from '../theme';
import { Check, Empty, Header, IconBtn, Input, Label, T, TitleRow } from '../ui';

export default function Groceries() {
  const { data, update } = useStore();
  const [text, setText] = useState('');
  const open = data.groceries.filter((g) => !g.done);
  const done = data.groceries.filter((g) => g.done);

  const add = () => {
    const names = text.split(',').map((s) => s.trim()).filter(Boolean);
    if (!names.length) return;
    update((d) => { for (const n of names) d.groceries.push({ id: uid('g_'), name: n }); });
    setText('');
  };
  const toggle = (id: string) => update((d) => { const g = d.groceries.find((x) => x.id === id); if (g) g.done = !g.done; });
  const remove = (id: string) => update((d) => { d.groceries = d.groceries.filter((x) => x.id !== id); });
  const clearDone = () => Alert.alert('Clear bought items?', `${done.length} item${done.length > 1 ? 's' : ''} will be removed.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Clear', style: 'destructive', onPress: () => update((d) => { d.groceries = d.groceries.filter((x) => !x.done); }) },
  ]);

  const row = (g: { id: string; name: string; done?: boolean }) => (
    <Pressable key={g.id} onPress={() => toggle(g.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
      <Check on={!!g.done} />
      <T size={15} color={g.done ? C.muted : C.ink} style={[{ flex: 1 }, g.done ? { textDecorationLine: 'line-through' } : null]}>{g.name}</T>
      <Pressable onPress={() => remove(g.id)} hitSlop={10} accessibilityLabel={`Remove ${g.name}`}>
        <Icon name="x" size={16} color={C.faint} />
      </Pressable>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header>
        <TitleRow back={false} title="Groceries" size={26} sub={open.length ? `${open.length} to buy` : 'All done'}
          right={done.length ? <IconBtn name="trash" label="Clear bought items" onPress={clearDone} /> : undefined} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Input boxStyle={{ flex: 1 }} value={text} onChangeText={setText} placeholder="Add items (separate with commas)"
            returnKeyType="done" onSubmitEditing={add} submitBehavior="submit" />
          <IconBtn name="plus" label="Add" onPress={add} />
        </View>
      </Header>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 8 }}>
        {open.map(row)}
        {data.groceries.length === 0 && <Empty text={'Your list is empty.\nAdd items above, or use “Add missing to groceries” on a recipe.'} />}
        {done.length > 0 && (
          <View style={{ marginTop: 18 }}>
            <Label>Bought · {done.length}</Label>
            {done.map(row)}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
