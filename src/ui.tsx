import React from 'react';
import {
  KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleProp, Text, TextInput, TextInputProps, TextProps,
  TextStyle, View, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from './icons';
import { useNav } from './nav';
import { useStore } from './store';
import { C, F } from './theme';
import { Kind, KINDS } from './types';

type W = 'regular' | 'medium' | 'semibold' | 'head';

export function T({ w = 'regular', size = 15, color = C.ink, style, ...p }: TextProps & {
  w?: W; size?: number; color?: string; style?: StyleProp<TextStyle>;
}) {
  return <Text {...p} style={[{ fontFamily: F[w], fontSize: size, color, includeFontPadding: false }, style]} />;
}

export const glow = (c: string, r = 12) => ({ boxShadow: `0 0 ${r}px ${c}66` }) as ViewStyle;

export function Header({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const ins = useSafeAreaInsets();
  return (
    <View style={[{
      backgroundColor: C.bar, paddingTop: ins.top + 12, paddingHorizontal: 20, paddingBottom: 16, gap: 12,
      borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
    }, style]}>
      {children}
    </View>
  );
}

export function IconBtn({ name, onPress, label, glass = true, color = C.ink, size = 18, style }: {
  name: IconName; onPress?: () => void; label: string; glass?: boolean; color?: string; size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable accessibilityLabel={label} accessibilityRole="button" onPress={onPress} hitSlop={4}
      style={({ pressed }) => [{
        width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
        borderWidth: glass ? 1 : 0, borderColor: C.gline, backgroundColor: glass ? C.glass : 'transparent',
        opacity: pressed ? 0.6 : 1,
      }, style]}>
      <Icon name={name} size={size} color={color} />
    </Pressable>
  );
}

export function TitleRow({ title, sub, back = true, right, size = 24 }: {
  title: string; sub?: string; back?: boolean; right?: React.ReactNode; size?: number;
}) {
  const nav = useNav();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {back && <IconBtn name="left" label="Back" onPress={() => nav.pop()} />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <T w="head" size={size} numberOfLines={1} style={{ letterSpacing: -0.4 }}>{title}</T>
        {!!sub && <T size={13} color={C.muted} numberOfLines={1} style={{ marginTop: 2 }}>{sub}</T>}
      </View>
      {right}
    </View>
  );
}

export function Btn({ title, onPress, kind = 'fill', color = C.main, icon, style, disabled, height = 52 }: {
  title: string; onPress?: () => void; kind?: 'fill' | 'outline' | 'ghost'; color?: string; icon?: IconName;
  style?: StyleProp<ViewStyle>; disabled?: boolean; height?: number;
}) {
  const fill = kind === 'fill';
  const fg = fill ? C.dark : color;
  return (
    <Pressable onPress={disabled ? undefined : onPress} accessibilityRole="button" accessibilityState={{ disabled }}
      style={({ pressed }) => [{
        height, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
        paddingHorizontal: 14,
        backgroundColor: fill ? color : 'transparent', borderWidth: kind === 'outline' ? 2 : 0, borderColor: color,
        opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
      }, fill && !disabled ? glow(color, 16) : null, style]}>
      {icon && <Icon name={icon} size={16} color={fg} />}
      <T w="semibold" size={15} color={fg}>{title}</T>
    </Pressable>
  );
}

export function Label({ children, color = C.muted, style }: { children: React.ReactNode; color?: string; style?: StyleProp<TextStyle> }) {
  return <T w="semibold" size={13} color={color} style={[{ marginBottom: 6 }, style]}>{children}</T>;
}

export function Chip({ label, on, onPress, color = C.main, dot, icon, dashed, onLongPress }: {
  label: string; on?: boolean; onPress?: () => void; color?: string; dot?: string; icon?: IconName; dashed?: boolean;
  onLongPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} accessibilityRole="button" accessibilityState={{ selected: !!on }}
      style={({ pressed }) => ({
        height: 38, paddingHorizontal: 14, borderRadius: 19, flexDirection: 'row', alignItems: 'center', gap: 7,
        borderWidth: 1, borderStyle: dashed ? 'dashed' : 'solid', borderColor: on ? color : C.gline,
        backgroundColor: on ? color : dashed ? 'transparent' : C.glass, opacity: pressed ? 0.7 : 1,
      })}>
      {!!dot && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: on ? C.dark : dot }} />}
      {icon && <Icon name={icon} size={14} color={on ? C.dark : dashed ? C.muted : C.ink} />}
      <T w="semibold" size={13} color={on ? C.dark : dashed ? C.muted : C.ink}>{label}</T>
    </Pressable>
  );
}

export function ChipRow({ children, bleed = 20 }: { children: React.ReactNode; bleed?: number }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      style={{ marginHorizontal: -bleed, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: bleed }}>
      {children}
    </ScrollView>
  );
}

/** "All · Tamil · North Indian · … · + Add" */
export function CuisineChips({ value, onChange, bleed, allowAdd = true, allLabel = 'All' }: { value: string; onChange: (id: string) => void; bleed?: number; allowAdd?: boolean; allLabel?: string }) {
  const { data } = useStore();
  const nav = useNav();
  return (
    <ChipRow bleed={bleed}>
      <Chip label={allLabel} on={value === 'all'} onPress={() => onChange('all')} />
      {data.cuisines.filter((c) => !c.hidden).map((c) => (
        <Chip key={c.id} label={c.name} dot={c.color} on={value === c.id} onPress={() => onChange(c.id)} />
      ))}
      {allowAdd && <Chip label="Add" icon="plus" dashed onPress={() => nav.push({ name: 'cuisines', add: true })} />}
    </ChipRow>
  );
}

export function CuisineTag({ id }: { id?: string | null }) {
  const { data } = useStore();
  if (!id) return null;
  const c = id === 'mixed' ? { name: 'Mixed', color: '#C9CCD3' } : data.cuisines.find((x) => x.id === id);
  if (!c) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.glass, borderRadius: 6, paddingVertical: 3, paddingHorizontal: 7, alignSelf: 'center' }}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.color }} />
      <T w="semibold" size={11} color="#C9CCD3">{c.name}</T>
    </View>
  );
}

export function Badge({ text, color }: { text: string; color: string }) {
  return (
    <View style={{ backgroundColor: color + '1F', borderRadius: 6, paddingVertical: 3, paddingHorizontal: 7, alignSelf: 'center' }}>
      <T w="semibold" size={11} color={color}>{text}</T>
    </View>
  );
}

export function Toggle({ on, onChange, color = C.main }: { on: boolean; onChange: (v: boolean) => void; color?: string }) {
  return (
    <Pressable onPress={() => onChange(!on)} accessibilityRole="switch" accessibilityState={{ checked: on }} hitSlop={8}
      style={{ width: 46, height: 28, borderRadius: 14, padding: 3, backgroundColor: on ? color : '#3A3D48', justifyContent: 'center' }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: on ? C.dark : C.ink, alignSelf: on ? 'flex-end' : 'flex-start' }} />
    </Pressable>
  );
}

export function Check({ on, color = C.main }: { on: boolean; color?: string }) {
  return (
    <View style={{
      width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: on ? color : '#5A5E69',
      backgroundColor: on ? color : 'transparent', alignItems: 'center', justifyContent: 'center',
    }}>
      {on && <Icon name="check" size={14} color={C.dark} width={3} />}
    </View>
  );
}

export function Input(p: TextInputProps & { icon?: IconName; boxStyle?: StyleProp<ViewStyle> }) {
  const { icon, boxStyle, style, ...rest } = p;
  return (
    <View style={[{
      flexDirection: 'row', alignItems: p.multiline ? 'flex-start' : 'center', gap: 8, minHeight: 46, minWidth: 0,
      backgroundColor: C.glass, borderWidth: 1, borderColor: C.gline, borderRadius: 12, paddingHorizontal: 12,
    }, boxStyle]}>
      {icon && <Icon name={icon} size={18} color={C.muted} />}
      <TextInput placeholderTextColor={C.placeholder} cursorColor={C.main} selectionColor={C.main + '66'}
        {...rest}
        style={[{ flex: 1, minWidth: 0, fontFamily: F.regular, fontSize: 15, color: C.ink, paddingVertical: p.multiline ? 10 : 8 }, style]} />
    </View>
  );
}

export function Seg<K extends string>({ opts, value, onChange, colorFor }: {
  opts: { key: K; label: string }[]; value: K; onChange: (k: K) => void; colorFor?: (k: K) => string;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 4, backgroundColor: C.glass, borderWidth: 1, borderColor: C.gline, borderRadius: 12, padding: 4 }}>
      {opts.map((o) => {
        const on = o.key === value;
        const c = colorFor ? colorFor(o.key) : C.main;
        return (
          <Pressable key={o.key} onPress={() => onChange(o.key)} accessibilityRole="tab" accessibilityState={{ selected: on }}
            style={{ flex: 1, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c : 'transparent' }}>
            <T w="semibold" size={13} color={on ? C.dark : C.ink}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function MealTabs({ value, onChange }: { value: Kind; onChange: (k: Kind) => void }) {
  return <Seg opts={KINDS} value={value} onChange={onChange} colorFor={(k) => (k === 'snacks' ? C.snack : C.main)} />;
}

export function Sheet({ visible, onClose, title, sub, children, tall, footer }: {
  visible: boolean; onClose: () => void; title: string; sub?: string; children: React.ReactNode; tall?: boolean;
  footer?: React.ReactNode;
}) {
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' }} onPress={onClose} accessibilityLabel="Close" />
        <View style={{
          backgroundColor: C.bar, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 10,
          maxHeight: '92%', ...(tall ? { height: '92%' } : null), paddingBottom: footer ? 0 : ins.bottom + 16,
        }}>
          <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)' }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12, gap: 12 }}>
            <View style={{ flex: 1 }}>
              <T w="head" size={22}>{title}</T>
              {!!sub && <T size={13} color={C.muted} style={{ marginTop: 2 }}>{sub}</T>}
            </View>
            <IconBtn name="x" label="Close" onPress={onClose} />
          </View>
          <View style={{ flexShrink: 1, flexGrow: tall ? 1 : 0 }}>{children}</View>
          {footer && <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: ins.bottom + 16 }}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export interface MenuItem { label: string; icon: IconName; onPress: () => void; color?: string }
export function MenuSheet({ visible, onClose, title, sub, items }: {
  visible: boolean; onClose: () => void; title: string; sub?: string; items: MenuItem[];
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title} sub={sub}>
      <View style={{ paddingHorizontal: 20, gap: 4 }}>
        {items.map((it) => (
          <Pressable key={it.label} onPress={() => { onClose(); setTimeout(it.onPress, 250); }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, height: 54, borderRadius: 14, paddingHorizontal: 14, backgroundColor: pressed ? C.glass : 'transparent' })}>
            <Icon name={it.icon} size={20} color={it.color ?? C.ink} />
            <T w="medium" size={16} color={it.color ?? C.ink}>{it.label}</T>
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}

export function Row({ children, style, onPress, onLongPress }: {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; onLongPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} disabled={!onPress && !onLongPress}
      style={({ pressed }) => [{
        flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.surf, borderWidth: 1, borderColor: C.line,
        borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, opacity: pressed ? 0.75 : 1,
      }, style]}>
      {children}
    </Pressable>
  );
}

export function Empty({ text }: { text: string }) {
  return <T size={14} color={C.muted} style={{ textAlign: 'center', paddingVertical: 24, lineHeight: 20 }}>{text}</T>;
}

export function Screen({ children, scroll = true, bottomPad = 24, header }: {
  children: React.ReactNode; scroll?: boolean; bottomPad?: number; header?: React.ReactNode;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {header}
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 12, paddingBottom: bottomPad, gap: 12 }}>
          {children}
        </ScrollView>
      ) : children}
    </View>
  );
}

export function Star({ on, onPress, size = 20 }: { on?: boolean; onPress?: () => void; size?: number }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityLabel={on ? 'Unfavourite' : 'Favourite'}>
      <Icon name="star" size={size} color={on ? C.main : C.faint} fill={on ? C.main : 'none'} />
    </Pressable>
  );
}

/** Floating action button, bottom right. */
export function Fab({ label, icon, onPress, color = C.main, bottom = 16 }: {
  label: string; icon: IconName; onPress: () => void; color?: string; bottom?: number;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [{
        position: 'absolute', right: 20, bottom, height: 56, paddingLeft: 16, paddingRight: 22, borderRadius: 18,
        backgroundColor: color, flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.85 : 1,
        boxShadow: `0 0 22px ${color}77, 0 6px 16px rgba(0,0,0,0.5)`,
      } as ViewStyle]}>
      <Icon name={icon} size={20} color={C.dark} width={2.5} />
      <T w="semibold" size={16} color={C.dark}>{label}</T>
    </Pressable>
  );
}
