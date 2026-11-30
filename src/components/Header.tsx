import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

/** The blue bar at the top of every screen. */
export function Header({ title, onTitlePress, left, right, back, children, align = 'center' }: {
  title?: ReactNode; onTitlePress?: () => void; left?: ReactNode; right?: ReactNode; back?: boolean; children?: ReactNode;
  /** 'left': back button, then the title, then `right` (Intercom's conversation header) */
  align?: 'center' | 'left';
}) {
  const insets = useSafeAreaInsets();
  const backButton = (
    <Pressable hitSlop={8} style={({ pressed }) => [s.back, pressed && { opacity: 0.7 }]} accessibilityLabel="Back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      <Ionicons name="chevron-back" size={24} color={colors.headerText} />
    </Pressable>
  );
  if (align === 'left') {
    return (
      <View style={[s.wrap, { paddingTop: insets.top + 6 }]}>
        <View style={s.row}>
          {back ? backButton : left}
          <Pressable style={s.leftTitle} onPress={onTitlePress} disabled={!onTitlePress}>
            {typeof title === 'string' ? <Text numberOfLines={1} style={[s.title, { fontWeight: '600', fontSize: 18 }]}>{title}</Text> : title}
          </Pressable>
          {right}
        </View>
        {children}
      </View>
    );
  }
  return (
    <View style={[s.wrap, { paddingTop: insets.top + 6 }]}>
      <View style={s.row}>
        <View style={s.side}>
          {back ? backButton : left}
        </View>
        <Pressable style={s.center} onPress={onTitlePress} disabled={!onTitlePress}>
          {typeof title === 'string' ? <Text numberOfLines={1} style={s.title}>{title}</Text> : title}
        </Pressable>
        <View style={[s.side, { alignItems: 'flex-end' }]}>{right}</View>
      </View>
      {children}
    </View>
  );
}

export function HeaderPill({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.pill, pressed && { opacity: 0.7 }]}>
      <Text style={s.pillText}>{label}</Text>
    </Pressable>
  );
}

export function RoundButton({ icon, onPress, label }: { icon: keyof typeof Ionicons.glyphMap; onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} style={({ pressed }) => [s.round, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={20} color={colors.headerText} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { backgroundColor: colors.header, paddingHorizontal: 14, paddingBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 40 },
  side: { width: 86, justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.headerText, fontSize: 17, fontWeight: '700' },
  leftTitle: { flex: 1, marginHorizontal: 12, justifyContent: 'center' },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  pill: { backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10 },
  pillText: { color: colors.headerText, fontWeight: '500', fontSize: 16 },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
});
