import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

/** The blue bar at the top of every screen. */
export function Header({ title, onTitlePress, left, right, back, children }: {
  title?: ReactNode; onTitlePress?: () => void; left?: ReactNode; right?: ReactNode; back?: boolean; children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.wrap, { paddingTop: insets.top + 6 }]}>
      <View style={s.row}>
        <View style={s.side}>
          {back ? (
            <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityLabel="Back">
              <Ionicons name="chevron-back" size={26} color={colors.headerText} />
            </Pressable>
          ) : left}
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
  pill: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 7 },
  pillText: { color: colors.headerText, fontWeight: '600', fontSize: 14 },
  round: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
});
