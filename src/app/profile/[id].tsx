import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { Card, Field } from '../../components/Card';
import { Header } from '../../components/Header';
import { Segmented } from '../../components/Segmented';
import { Sheet, SheetRow } from '../../components/Sheet';
import { cachedContact, DEVICE_KEYS, loadContact, updateCustomer } from '../../lib/contacts';
import { customerName, deviceLabel, fmtDate, localTime, plain, timeAgo, timeAgoLong } from '../../lib/format';
import { useApp } from '../../lib/store';
import type { ContactDetail } from '../../lib/types';
import { colors } from '../../theme';

const STATUS_LABEL: Record<string, string> = { open: 'Open', waiting: 'Waiting', resolved: 'Closed', closed: 'Closed', archived: 'Archived', merged: 'Merged' };

export default function Profile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<ContactDetail | undefined>(cachedContact(id));
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'user' | 'conversations'>('user');
  const [menu, setMenu] = useState(false);
  const [tagSheet, setTagSheet] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const tagNames = useApp(s => s.tagNames);

  const refresh = () => loadContact(id).then(d => { setData(d); setError(null); }).catch(e => setError(e.message));
  useEffect(() => { refresh(); }, [id]);

  if (!data) {
    return <View style={{ flex: 1 }}><Header back title="Profile" />
      <View style={{ padding: 30, alignItems: 'center' }}>{error ? <Text style={{ color: colors.danger }}>{error}</Text> : <ActivityIndicator />}</View>
    </View>;
  }

  const c = data.customer;
  const name = customerName(c);
  const isUser = !!c.externalId;
  const local = localTime(c.session?.timezone);
  const where = [c.session?.country, local ? `${local} local time` : null].filter(Boolean).join(' · ');
  const attrs = c.attributes || {};
  const deviceAttrs = Object.entries(attrs).filter(([k]) => DEVICE_KEYS[k]);
  const otherAttrs = Object.entries(attrs).filter(([k]) => !DEVICE_KEYS[k]);
  const os = c.session?.os || '';
  const platform = /ios|iphone|ipad/i.test(os) ? 'iOS' : /android/i.test(os) ? 'Android' : 'Web';

  const copy = async (label: string, value?: string) => {
    setMenu(false);
    if (!value) return;
    await Clipboard.setStringAsync(value);
    Alert.alert('Copied', `${label} copied to the clipboard.`);
  };

  const setTags = async (tags: string[]) => {
    try {
      const updated = await updateCustomer(c.id, { tags });
      setData(d => (d ? { ...d, customer: { ...d.customer, ...updated, tags } } : d));
    } catch (e: any) { Alert.alert("Couldn't save tags", e.message); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.screen }}>
      <Header back title="" right={
        <Pressable onPress={() => setMenu(true)} hitSlop={12} accessibilityLabel="More"><Ionicons name="ellipsis-horizontal" size={24} color="#fff" /></Pressable>
      }>
        <View style={s.hero}>
          <Avatar name={name} seed={c.id} size={72} />
          <Text style={s.name} numberOfLines={1}>{name}</Text>
          {where ? <Text style={s.where}>{where}</Text> : null}
          <View style={s.badge}><Text style={s.badgeText}>{isUser ? 'USER' : 'LEAD'}</Text></View>
        </View>
        <View style={{ marginTop: 14 }}>
          <Segmented dark value={tab} onChange={setTab} options={[{ key: 'user', label: isUser ? 'User' : 'Lead' }, { key: 'conversations', label: `Conversations (${data.conversations.length})` }]} />
        </View>
      </Header>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await refresh(); setRefreshing(false); }} />}>
        {tab === 'user' ? (
          <>
            <Card title="Tags" right={<Pressable onPress={() => setTagSheet(true)} hitSlop={8}><Text style={s.link}>+ Add</Text></Pressable>}>
              <View style={s.tags}>
                {c.tags?.length ? c.tags.map(t => (
                  <Pressable key={t} onLongPress={() => Alert.alert(`Remove tag “${t}”?`, undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => setTags(c.tags.filter(x => x !== t)) }])} style={s.tag}>
                    <Text style={s.tagText}>{t}</Text>
                  </Pressable>
                )) : <Text style={s.muted}>No tags yet</Text>}
              </View>
            </Card>

            <Card title="Details" right={<Pressable onPress={() => router.push(`/attributes/${encodeURIComponent(c.id)}`)} hitSlop={8}><Text style={s.link}>View all</Text></Pressable>}>
              <Field label="Email" value={c.email} />
              <Field label="Phone" value={c.phone} />
              <Field label="User id" value={c.externalId} copy />
              <Field label="Internal id" value={c.id} copy />
              <Field label="Company" value={data.company?.name} />
              <Field label="Last seen" value={c.session?.lastSeen ? timeAgoLong(c.session.lastSeen) : undefined} />
              <Field label="First seen" value={c.session?.firstSeen ? fmtDate(c.session.firstSeen) : undefined} last />
            </Card>

            <Card title={platform === 'Web' ? 'Web' : `${platform} app`}>
              <Field label="Last seen" value={c.session?.lastSeen ? timeAgoLong(c.session.lastSeen) : undefined} />
              <Field label="Sessions" value={c.session?.totalConversations} />
              <Field label={platform === 'Web' ? 'Browser' : 'Device'} value={platform === 'Web' ? deviceLabel(undefined, c.session) : c.session?.device} />
              <Field label="OS" value={c.session?.os} />
              {platform === 'Web' ? <Field label="Last page" value={c.session?.currentPage} /> : null}
              <Field label="Location" value={c.session?.country} last={deviceAttrs.length === 0} />
              {deviceAttrs.map(([k, v], i) => <Field key={k} label={DEVICE_KEYS[k]} value={v} last={i === deviceAttrs.length - 1} />)}
            </Card>

            {otherAttrs.length ? (
              <Card title="Attributes">
                {otherAttrs.slice(0, 6).map(([k, v], i, arr) => <Field key={k} label={k} value={v} last={i === arr.length - 1} />)}
              </Card>
            ) : null}
          </>
        ) : (
          <Card>
            {data.conversations.length === 0 ? <Text style={[s.muted, { padding: 16 }]}>No conversations</Text> : null}
            {data.conversations.map((cv, i) => (
              <Pressable key={cv.id} onPress={() => router.push(`/conversation/${cv.id}`)}
                style={({ pressed }) => [s.conv, i === data.conversations.length - 1 && { borderBottomWidth: 0 }, pressed && { backgroundColor: '#F6F7F9' }]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.convTitle} numberOfLines={1}>{cv.title || `${cv.kind === 'ticket' ? 'Ticket' : 'Conversation'} ${cv.ticketNumber}`}</Text>
                  <Text style={s.muted} numberOfLines={2}>{plain(cv.snippet) || 'No messages'}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', marginLeft: 10 }}>
                  <Text style={s.muted}>{timeAgo(cv.updatedAt)}</Text>
                  <Text style={[s.status, (cv.status === 'open' || cv.status === 'waiting') && { color: colors.primary }]}>{STATUS_LABEL[cv.status] || cv.status}</Text>
                </View>
              </Pressable>
            ))}
          </Card>
        )}
      </ScrollView>

      <Sheet visible={menu} onClose={() => setMenu(false)}>
        <SheetRow label="Copy user id" sub={c.id} onPress={() => copy('User id', c.externalId || c.id)} icon={<Ionicons name="finger-print" size={20} color={colors.sub} />} />
        <SheetRow label="Copy email" sub={c.email || 'No email'} onPress={() => copy('Email', c.email)} icon={<Ionicons name="mail-outline" size={20} color={colors.sub} />} />
        <SheetRow label="Copy phone" sub={c.phone || 'No phone'} onPress={() => copy('Phone', c.phone)} icon={<Ionicons name="call-outline" size={20} color={colors.sub} />} />
      </Sheet>

      <Sheet visible={tagSheet} onClose={() => { setTagSheet(false); setNewTag(''); }} title="Add a tag">
        <View style={{ paddingHorizontal: 20, paddingBottom: 6 }}>
          <TextInput style={s.input} value={newTag} onChangeText={setNewTag} placeholder="New tag name" autoCorrect={false}
            onSubmitEditing={() => { const t = newTag.trim(); if (t && !c.tags.includes(t)) setTags([...(c.tags || []), t]); setTagSheet(false); setNewTag(''); }} returnKeyType="done" />
        </View>
        {tagNames.filter(t => !c.tags?.includes(t) && t.toLowerCase().includes(newTag.trim().toLowerCase())).map(t => (
          <SheetRow key={t} label={t} icon={<Ionicons name="pricetag-outline" size={18} color={colors.sub} />}
            onPress={() => { setTagSheet(false); setNewTag(''); setTags([...(c.tags || []), t]); }} />
        ))}
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: -8 },
  name: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 10, maxWidth: 320 },
  where: { color: 'rgba(255,255,255,0.85)', fontSize: 14, marginTop: 3 },
  badge: { marginTop: 8, backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  link: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 14 },
  tag: { backgroundColor: '#EEF2FF', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 },
  tagText: { color: colors.primary, fontWeight: '600', fontSize: 13 },
  muted: { color: colors.sub, fontSize: 13 },
  conv: { flexDirection: 'row', padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  convTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 2 },
  status: { fontSize: 12, fontWeight: '700', color: colors.faint, marginTop: 4 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
});
