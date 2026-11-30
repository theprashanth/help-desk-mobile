import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme';

const ICONS: Record<string, { icon: keyof typeof MaterialCommunityIcons.glyphMap; label: string }> = {
  contacts: { icon: 'card-account-details-outline', label: 'Contacts' },
  index: { icon: 'message-text-outline', label: 'Inbox' },
  settings: { icon: 'cog-outline', label: 'Settings' },
};

export const unstable_settings = { anchor: 'index' };

/** Floating pill bar (icons only, like Intercom): Contacts · Inbox · Settings */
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
              <MaterialCommunityIcons name={meta.icon} size={27} color={focused ? colors.primary : colors.text} />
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
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: 34, padding: 6, gap: 14,
    borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 8,
  },
  item: { width: 64, height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 26 },
  itemOn: { backgroundColor: '#EEEFF2' },
});
