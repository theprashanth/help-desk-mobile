import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRef, type ReactNode } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { closeConversation, reopenConversation, unsnoozeConversation } from '../lib/actions';
import type { InboxState } from '../lib/format';
import { colors } from '../theme';

type Act = { key: string; label: string; icon: keyof typeof Ionicons.glyphMap; color: string; run: () => void };

/** Swipe a row left: Open → Snooze + Close; Snoozed → Unsnooze + Close; Closed → Reopen. */
export function SwipeRow({ id, state, onSnooze, children }: { id: string; state: InboxState; onSnooze: (id: string) => void; children: ReactNode }) {
  const ref = useRef<SwipeableMethods>(null);
  const safely = (fn: () => Promise<void>, what: string) => () => {
    ref.current?.close();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    fn().catch(e => Alert.alert(`Couldn't ${what}`, e.message));
  };
  const acts: Act[] =
    state === 'open' ? [
      { key: 'snooze', label: 'Snooze', icon: 'time', color: colors.snooze, run: () => { ref.current?.close(); onSnooze(id); } },
      { key: 'close', label: 'Close', icon: 'checkmark-circle', color: colors.close, run: safely(() => closeConversation(id), 'close') },
    ] : state === 'snoozed' ? [
      { key: 'unsnooze', label: 'Unsnooze', icon: 'alarm', color: colors.snooze, run: safely(() => unsnoozeConversation(id), 'unsnooze') },
      { key: 'close', label: 'Close', icon: 'checkmark-circle', color: colors.close, run: safely(() => closeConversation(id), 'close') },
    ] : [
      { key: 'reopen', label: 'Reopen', icon: 'refresh-circle', color: colors.reopen, run: safely(() => reopenConversation(id), 'reopen') },
    ];

  return (
    <Swipeable ref={ref} friction={1.6} rightThreshold={40} overshootRight={false}
      renderRightActions={() => (
        <View style={{ flexDirection: 'row' }}>
          {acts.map(a => (
            <Pressable key={a.key} onPress={a.run} style={[s.act, { backgroundColor: a.color }]} accessibilityLabel={a.label} testID={`swipe-${a.key}-${id}`}>
              <Ionicons name={a.icon} size={22} color="#fff" />
              <Text style={s.label}>{a.label}</Text>
            </Pressable>
          ))}
        </View>
      )}>
      {children}
    </Swipeable>
  );
}

const s = StyleSheet.create({
  act: { width: 84, alignItems: 'center', justifyContent: 'center', gap: 4 },
  label: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
