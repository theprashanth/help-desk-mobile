import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { Header } from '../../components/Header';
import { Sheet, SheetRow } from '../../components/Sheet';
import { SnoozePicker } from '../../components/SnoozePicker';
import { assignConversation, assignTeam, closeConversation, reopenConversation, setPriority, unsnoozeConversation } from '../../lib/actions';
import type { Priority } from '../../lib/types';

const PRIORITIES: { key: Priority; label: string; color: string }[] = [
  { key: 'critical', label: 'Urgent', color: '#DC2626' },
  { key: 'high', label: 'High', color: '#EA580C' },
  { key: 'medium', label: 'Medium', color: '#CA8A04' },
  { key: 'low', label: 'Low', color: '#2563EB' },
  { key: 'none', label: 'No priority', color: '#9CA3AF' },
];
import { customerName, fmtWhen, isSnoozed } from '../../lib/format';
import { useApp } from '../../lib/store';
import { colors } from '../../theme';

function Row({ icon, label, value, onPress, color = colors.text, testID }: { icon: keyof typeof Ionicons.glyphMap; label: string; value?: string; onPress: () => void; color?: string; testID?: string }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: '#F6F7F9' }]} testID={testID}>
      <Ionicons name={icon} size={22} color={color} style={{ width: 30 }} />
      <Text style={[s.label, { color }]}>{label}</Text>
      {value ? <Text style={s.value} numberOfLines={1}>{value}</Text> : null}
      <Ionicons name="chevron-forward" size={18} color={colors.faint} />
    </Pressable>
  );
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={{ marginTop: 22 }}>
    <Text style={s.section}>{title}</Text>
    <View style={s.card}>{children}</View>
  </View>
);

export default function Actions() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const conv = useApp(s => s.conversations[id]);
  const me = useApp(s => s.agent);
  const agents = useApp(s => s.agents);
  const teams = useApp(s => s.teams);
  const server = useApp(s => s.server);
  const [snoozing, setSnoozing] = useState(false);
  const [assigning, setAssigning] = useState<null | 'teammate' | 'team' | 'priority'>(null);

  if (!conv) return <View style={{ flex: 1 }}><Header back title="Actions" /></View>;

  const closed = conv.status === 'closed' || conv.status === 'resolved';
  const snoozed = isSnoozed(conv);
  const assignee = agents.find(a => a.id === conv.assignedAgentId) || (conv.assignedAgentId === me?.id ? me : undefined);
  const team = teams.find(t => t.id === conv.teamId);
  const name = customerName(conv.customer);

  const run = (fn: () => Promise<void>, what: string, back = false) => {
    fn().then(() => { if (back) router.back(); }).catch(e => Alert.alert(`Couldn't ${what}`, e.message));
  };

  const share = () => {
    const link = `${server}/agent/inbox/all?c=${encodeURIComponent(conv.id)}`;
    Share.share({ message: `Conversation with ${name} (${conv.ticketNumber}): ${link}`, url: link }).catch(() => {});
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.screen }}>
      <Header back title="Actions" />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <Section title="CONVERSATION">
          {closed ? (
            <Row icon="refresh-circle-outline" label="Reopen" color={colors.reopen} onPress={() => run(() => reopenConversation(id), 'reopen', true)} testID="action-reopen" />
          ) : (
            <Row icon="checkmark-circle-outline" label="Close" color={colors.close} onPress={() => run(() => closeConversation(id), 'close', true)} testID="action-close" />
          )}
          {snoozed ? (
            <Row icon="alarm-outline" label="Unsnooze" value={`Until ${fmtWhen(conv.snoozedUntil!)}`} color={colors.snooze} onPress={() => run(() => unsnoozeConversation(id), 'unsnooze')} testID="action-unsnooze" />
          ) : !closed ? (
            <Row icon="time-outline" label="Snooze" color={colors.snooze} onPress={() => setSnoozing(true)} testID="action-snooze" />
          ) : null}
          <Row icon={conv.priority && conv.priority !== 'none' ? 'flag' : 'flag-outline'} label={conv.priority && conv.priority !== 'none' ? 'Priority' : 'Mark as priority'}
            value={conv.priority && conv.priority !== 'none' ? PRIORITIES.find(p => p.key === conv.priority)?.label : undefined}
            color={conv.priority && conv.priority !== 'none' ? PRIORITIES.find(p => p.key === conv.priority)?.color : colors.text}
            onPress={() => setAssigning('priority')} testID="action-priority" />
          <Row icon="person-outline" label="Assign" value={assignee ? (assignee.id === me?.id ? 'You' : assignee.name) : 'Unassigned'} onPress={() => setAssigning('teammate')} testID="action-assign" />
          <Row icon="people-outline" label="Team" value={team ? team.name : 'No team'} onPress={() => setAssigning('team')} testID="action-team" />
          <Row icon="share-outline" label="Share conversation" onPress={share} />
        </Section>

        <Section title="CUSTOMERS">
          <Pressable onPress={() => router.push(`/profile/${conv.customer.id}`)} style={({ pressed }) => [s.row, pressed && { backgroundColor: '#F6F7F9' }]}>
            <Avatar name={name} seed={conv.customer.id} size={36} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.label}>{name}</Text>
              {conv.customer.email ? <Text style={s.sub}>{conv.customer.email}</Text> : null}
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.faint} />
          </Pressable>
        </Section>
        <Text style={s.foot}>{conv.ticketNumber}</Text>
      </ScrollView>

      <SnoozePicker conversationId={snoozing ? id : null} onClose={() => setSnoozing(false)} onDone={() => router.back()} />

      <Sheet visible={assigning === 'teammate'} onClose={() => setAssigning(null)} title="Assign to">
        {me ? <SheetRow label="Me" selected={conv.assignedAgentId === me.id} icon={<Avatar name={me.name} seed={me.id} uri={me.avatar} size={30} />}
          onPress={() => { setAssigning(null); run(() => assignConversation(id, me.id), 'assign'); }} /> : null}
        {agents.filter(a => a.id !== me?.id).map(a => (
          <SheetRow key={a.id} label={a.name} sub={a.away ? 'Away' : undefined} selected={conv.assignedAgentId === a.id}
            icon={<Avatar name={a.name} seed={a.id} uri={a.avatar} size={30} />}
            onPress={() => { setAssigning(null); run(() => assignConversation(id, a.id), 'assign'); }} />
        ))}
        <SheetRow label="Unassigned" selected={!conv.assignedAgentId} icon={<Ionicons name="remove-circle-outline" size={30} color={colors.faint} />}
          onPress={() => { setAssigning(null); run(() => assignConversation(id, null), 'unassign'); }} />
      </Sheet>

      <Sheet visible={assigning === 'priority'} onClose={() => setAssigning(null)} title="Priority">
        {PRIORITIES.map(p => (
          <SheetRow key={p.key} label={p.label} selected={(conv.priority || 'none') === p.key}
            icon={<Ionicons name={p.key === 'none' ? 'flag-outline' : 'flag'} size={22} color={p.color} />}
            onPress={() => { setAssigning(null); run(() => setPriority(id, p.key), 'change priority'); }} />
        ))}
      </Sheet>

      <Sheet visible={assigning === 'team'} onClose={() => setAssigning(null)} title="Team inbox">
        {teams.length === 0 ? <Text style={[s.sub, { padding: 20, textAlign: 'center' }]}>No teams yet. Create them in the desktop dashboard (Settings › Teams).</Text> : null}
        {teams.map(t => (
          <SheetRow key={t.id} label={`${t.emoji ? t.emoji + ' ' : ''}${t.name}`} selected={conv.teamId === t.id}
            onPress={() => { setAssigning(null); run(() => assignTeam(id, t.id), 'move'); }} />
        ))}
        {teams.length ? <SheetRow label="No team" selected={!conv.teamId} onPress={() => { setAssigning(null); run(() => assignTeam(id, null), 'move'); }} /> : null}
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  section: { fontSize: 12, fontWeight: '700', color: colors.sub, marginLeft: 20, marginBottom: 6, letterSpacing: 0.5 },
  card: { backgroundColor: '#fff', marginHorizontal: 14, borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  label: { flex: 1, fontSize: 16, color: colors.text, fontWeight: '500' },
  value: { fontSize: 15, color: colors.sub, marginRight: 6, maxWidth: 150 },
  sub: { fontSize: 13, color: colors.sub, marginTop: 2 },
  foot: { textAlign: 'center', color: colors.faint, marginTop: 20, fontSize: 12 },
});
