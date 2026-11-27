import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { snoozeConversation } from '../lib/actions';
import { computeSnoozeUntil, fmtWhen, snoozeOptions } from '../lib/format';
import { useApp } from '../lib/store';
import { colors } from '../theme';
import { Sheet, SheetRow } from './Sheet';

/** Quick snooze menu: the workspace's snooze options, plus "Custom…" with a date & time picker. */
export function SnoozePicker({ conversationId, onClose, onDone }: { conversationId: string | null; onClose: () => void; onDone?: () => void }) {
  const presets = useApp(s => s.snoozePresets);
  const [custom, setCustom] = useState<Date | null>(null);
  const options = snoozeOptions(presets);

  const apply = async (iso: string) => {
    if (!conversationId) return;
    onClose(); setCustom(null);
    try { await snoozeConversation(conversationId, iso); onDone?.(); }
    catch (e: any) { Alert.alert("Couldn't snooze", e.message); }
  };

  const openCustom = () => {
    const start = new Date(Date.now() + 60 * 60 * 1000);
    start.setMinutes(0, 0, 0);
    if (Platform.OS === 'android') {
      // Android: a date dialog, then a time dialog
      DateTimePickerAndroid.open({
        value: start, mode: 'date', minimumDate: new Date(),
        onValueChange: (_e, date) => {
          DateTimePickerAndroid.open({ value: date, mode: 'time', onValueChange: (_e2, t) => { if (t > new Date()) apply(t.toISOString()); } });
        },
      });
      return;
    }
    setCustom(start);
  };

  return (
    <Sheet visible={!!conversationId} onClose={() => { setCustom(null); onClose(); }} title={custom ? 'Snooze until' : 'Snooze'}>
      {custom ? (
        <View style={{ paddingHorizontal: 16 }}>
          <DateTimePicker value={custom} mode="datetime" display="inline" minimumDate={new Date()} onValueChange={(_e, d) => setCustom(d)} />
          <View style={s.customRow}>
            <Pressable onPress={() => setCustom(null)} style={[s.btn, s.btnGhost]}><Text style={s.ghostText}>Back</Text></Pressable>
            <Pressable onPress={() => (custom > new Date() ? apply(custom.toISOString()) : Alert.alert('Pick a time in the future'))} style={[s.btn, s.btnPrimary]} testID="snooze-custom-apply">
              <Text style={s.primaryText}>Snooze until {fmtWhen(custom.toISOString())}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <>
          {options.map(o => (
            <SheetRow key={o.value} label={o.label} right={<Text style={s.when}>{o.sub}</Text>}
              icon={<Ionicons name="time-outline" size={20} color={colors.snooze} />}
              onPress={() => apply(computeSnoozeUntil(o.value))} />
          ))}
          <SheetRow label="Custom…" icon={<Ionicons name="calendar-outline" size={20} color={colors.snooze} />} onPress={openCustom} />
        </>
      )}
    </Sheet>
  );
}

const s = StyleSheet.create({
  when: { color: colors.sub, fontSize: 14 },
  customRow: { flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 8 },
  btn: { borderRadius: 12, paddingVertical: 13, alignItems: 'center', paddingHorizontal: 14 },
  btnGhost: { backgroundColor: '#F1F2F4' },
  btnPrimary: { backgroundColor: colors.snooze, flex: 1 },
  ghostText: { fontWeight: '600', color: colors.text },
  primaryText: { fontWeight: '700', color: '#fff' },
});
