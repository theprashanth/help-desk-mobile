import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { Header } from '../../components/Header';
import { api, FIXED_SERVER } from '../../lib/api';
import { saveAgent, savePrefs, signOut } from '../../lib/session';
import { useApp } from '../../lib/store';
import type { Agent } from '../../lib/types';
import { colors } from '../../theme';
import { PILL_SPACE } from './_layout';

function Row({ icon, label, sub, right, onPress, danger }: { icon: keyof typeof Ionicons.glyphMap; label: string; sub?: string; right?: React.ReactNode; onPress?: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.row, pressed && onPress && { backgroundColor: '#F6F7F9' }]}>
      <Ionicons name={icon} size={21} color={danger ? colors.danger : colors.sub} style={{ width: 30 }} />
      <View style={{ flex: 1 }}>
        <Text style={[s.label, danger && { color: colors.danger }]}>{label}</Text>
        {sub ? <Text style={s.sub}>{sub}</Text> : null}
      </View>
      {right}
    </Pressable>
  );
}

export default function Settings() {
  const agent = useApp(s => s.agent);
  const server = useApp(s => s.server);
  const prefs = useApp(s => s.prefs);
  const brand = useApp(s => s.brand);
  const connected = useApp(s => s.socketConnected);
  const [savingAway, setSavingAway] = useState(false);

  const setAway = async (away: boolean) => {
    if (!agent) return;
    setSavingAway(true);
    saveAgent({ ...agent, away });
    try {
      const updated = await api<Agent>('/auth/profile/status', { method: 'PUT', body: { away } });
      saveAgent({ ...agent, ...updated });
    } catch (e: any) {
      saveAgent({ ...agent, away: !away });
      Alert.alert("Couldn't change Away mode", e.message);
    } finally { setSavingAway(false); }
  };

  const confirmSignOut = () => Alert.alert('Sign out?', 'You can sign in again any time.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
  ]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.screen }}>
      <Header title="Settings" />
      <ScrollView contentContainerStyle={{ paddingBottom: PILL_SPACE + 10 }}>
        <View style={s.me}>
          <Avatar name={agent?.name || '?'} seed={agent?.id} uri={agent?.avatar} size={56} />
          <View style={{ marginLeft: 14, flex: 1 }}>
            <Text style={s.myName}>{agent?.name}</Text>
            <Text style={s.sub}>{agent?.email}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 }}>
              <View style={[s.dot, { backgroundColor: agent?.away ? colors.snooze : connected ? colors.reopen : colors.faint }]} />
              <Text style={s.sub}>{agent?.away ? 'Away' : connected ? 'Active' : 'Offline'}</Text>
            </View>
          </View>
        </View>

        <Text style={s.section}>STATUS</Text>
        <View style={s.card}>
          <Row icon="moon-outline" label="Away mode" sub="New conversations won't be assigned to you, and you show as away."
            right={<Switch value={!!agent?.away} disabled={savingAway} onValueChange={setAway} testID="away-switch" />} />
        </View>

        <Text style={s.section}>NOTIFICATIONS</Text>
        <View style={s.card}>
          <Row icon="volume-high-outline" label="Sound" sub="Chime when a customer writes while the app is open"
            right={<Switch value={prefs.sound} onValueChange={v => savePrefs({ sound: v })} />} />
          <Row icon="phone-portrait-outline" label="Vibration" right={<Switch value={prefs.vibrate} onValueChange={v => savePrefs({ vibrate: v })} />} />
        </View>
        <Text style={s.note}>Alerts work while the app is open. When it's closed you get push notifications (needs the server update and your own app build — see the README).</Text>

        <Text style={s.section}>ACCOUNT</Text>
        <View style={s.card}>
          {FIXED_SERVER ? null : <Row icon="server-outline" label="Server" sub={server} />}
          <Row icon="log-out-outline" label="Sign out" danger onPress={confirmSignOut} />
        </View>
        <Text style={s.version}>{brand?.name ? `${brand.name} · ` : ''}Version {Constants.expoConfig?.version || ''}</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  me: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', margin: 14, marginBottom: 0, borderRadius: 14, padding: 16 },
  myName: { fontSize: 18, fontWeight: '700', color: colors.text },
  dot: { width: 8, height: 8, borderRadius: 4 },
  section: { fontSize: 12, fontWeight: '700', color: colors.sub, letterSpacing: 0.5, marginTop: 22, marginBottom: 6, marginLeft: 20 },
  card: { backgroundColor: '#fff', marginHorizontal: 14, borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  label: { fontSize: 16, color: colors.text, fontWeight: '500' },
  sub: { fontSize: 13, color: colors.sub, marginTop: 2 },
  note: { fontSize: 12, color: colors.faint, marginHorizontal: 22, marginTop: 8, lineHeight: 17 },
  version: { textAlign: 'center', color: colors.faint, fontSize: 12, marginTop: 24 },
});
