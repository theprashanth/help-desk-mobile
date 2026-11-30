import { Ionicons } from '@expo/vector-icons';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme';

const ICONS: Record<string, { on: keyof typeof Ionicons.glyphMap; off: keyof typeof Ionicons.glyphMap; label: string }> = {
  contacts: { on: 'people', off: 'people-outline', label: 'Contacts' },
  index: { on: 'chatbubbles', off: 'chatbubbles-outline', label: 'Inbox' },
  settings: { on: 'settings', off: 'settings-outline', label: 'Settings' },
};

export const unstable_settings = { anchor: 'index' };

/** Floating pill bar: Contacts · Inbox · Settings */
function PillBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[s.outer, { bottom: Math.max(insets.bottom, 12) }]}>
      <View style={s.pill}>
        {state.routes.map((route, i) => {
          const meta = ICONS[route.name];
          if (!meta) return null;
          const focused = state.index === i;
          return (
            <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={meta.label}
              onPress={() => {
                const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !e.defaultPrevented) navigateToTab(route.key);
              }}
              style={[s.item, focused && s.itemOn]}>
              <Ionicons name={focused ? meta.on : meta.off} size={20} color={focused ? colors.primary : colors.sub} />
              <Text style={[s.label, focused && { color: colors.primary }]}>{meta.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs backBehavior="initialRoute" tabBar={p => <PillBar {...p} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="contacts" />
      <Tabs.Screen name="index" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

/** Space lists should leave at the bottom so the pill bar doesn't cover them. */
export const PILL_SPACE = 96;

const s = StyleSheet.create({
  outer: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: {
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: 30, padding: 6, gap: 4,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 8,
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24 },
  itemOn: { backgroundColor: '#E8EEFF' },
  label: { fontSize: 13, fontWeight: '600', color: colors.sub },
});
