import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { ConversationRow } from '../../components/ConversationRow';
import { Header, RoundButton } from '../../components/Header';
import { Segmented } from '../../components/Segmented';
import { SnoozePicker } from '../../components/SnoozePicker';
import { SwipeRow } from '../../components/SwipeRow';
import { useViews, viewLabel, ViewPicker } from '../../components/ViewPicker';
import { activityAt, InboxState, matchesState, matchesView } from '../../lib/format';
import { refreshConversations } from '../../lib/session';
import { useApp } from '../../lib/store';
import type { Conversation } from '../../lib/types';
import { colors } from '../../theme';
import { PILL_SPACE } from './_layout';

const STATE_LABEL: Record<InboxState, string> = { open: 'open', snoozed: 'snoozed', closed: 'closed' };

export default function Inbox() {
  const conversations = useApp(s => s.conversations);
  const loaded = useApp(s => s.loadedConversations);
  const me = useApp(s => s.agent?.id);
  const mentionIds = useApp(s => s.mentionIds);
  const connected = useApp(s => s.socketConnected);
  const views = useViews();
  const [view, setView] = useState('all');
  const [tab, setTab] = useState<InboxState>('open');
  const [newestFirst, setNewestFirst] = useState(true);
  const [picker, setPicker] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const list = useMemo(() => {
    const now = Date.now();
    const out = Object.values(conversations).filter(c => matchesView(c, view, me, mentionIds) && matchesState(c, tab, now));
    out.sort((a, b) => (newestFirst ? activityAt(b).localeCompare(activityAt(a)) : activityAt(a).localeCompare(activityAt(b))));
    return out;
  }, [conversations, view, me, mentionIds, tab, newestFirst]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try { await refreshConversations(); setError(null); } catch (e: any) { setError(e.message); }
    setRefreshing(false);
  }, []);

  const [snoozing, setSnoozing] = useState<string | null>(null);
  const renderItem = useCallback(({ item }: { item: Conversation }) => (
    <SwipeRow id={item.id} state={tab} onSnooze={setSnoozing}>
      <ConversationRow c={item} onPress={() => router.push(`/conversation/${item.id}`)} />
    </SwipeRow>
  ), [tab]);

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <Header
        title={
          <Pressable onPress={() => setPicker(true)} style={s.picker} accessibilityLabel="Choose inbox" testID="view-picker">
            <Text style={s.pickerText} numberOfLines={1}>{viewLabel(views, view)}</Text>
            <Ionicons name="chevron-down" size={16} color="#fff" />
          </Pressable>
        }
        onTitlePress={() => setPicker(true)}
        left={!connected ? <View style={s.offline}><Text style={s.offlineText}>Offline</Text></View> : undefined}
        right={<RoundButton icon="search" label="Search" onPress={() => router.push('/search')} />}
      >
        <View style={{ marginTop: 12 }}>
          <Segmented dark value={tab} onChange={setTab} options={[{ key: 'open', label: 'Open' }, { key: 'snoozed', label: 'Snoozed' }, { key: 'closed', label: 'Closed' }]} />
        </View>
      </Header>

      <View style={s.bar}>
        <Text style={s.count}>{list.length} {STATE_LABEL[tab]} conversation{list.length === 1 ? '' : 's'}</Text>
        <Pressable onPress={() => setNewestFirst(v => !v)} style={s.sort} hitSlop={8} testID="sort-toggle">
          <Text style={s.sortText}>{newestFirst ? 'Newest' : 'Oldest'}</Text>
          <Ionicons name={newestFirst ? 'arrow-down' : 'arrow-up'} size={14} color={colors.primary} />
        </Pressable>
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}

      {!loaded ? <ActivityIndicator style={{ marginTop: 40 }} /> : (
        <FlatList
          data={list}
          keyExtractor={c => c.id}
          renderItem={renderItem}
          ItemSeparatorComponent={() => <View style={s.sep} />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={{ paddingBottom: PILL_SPACE }}
          ListEmptyComponent={<View style={s.empty}><Ionicons name="checkmark-done-circle-outline" size={48} color={colors.faint} /><Text style={s.emptyText}>Nothing here. Nice work!</Text></View>}
          initialNumToRender={14}
          windowSize={9}
        />
      )}
      <SnoozePicker conversationId={snoozing} onClose={() => setSnoozing(null)} />
      <ViewPicker visible={picker} onClose={() => setPicker(false)} value={view} onChange={setView} />
    </View>
  );
}

const s = StyleSheet.create({
  picker: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4 },
  pickerText: { color: '#fff', fontWeight: '800', fontSize: 18, maxWidth: 180 },
  offline: { backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  offlineText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  count: { fontSize: 14, color: colors.sub, fontWeight: '600' },
  sort: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sortText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginLeft: 72 },
  empty: { alignItems: 'center', marginTop: 80, gap: 10 },
  emptyText: { color: colors.sub, fontSize: 15 },
  error: { color: colors.danger, paddingHorizontal: 16, paddingTop: 8 },
});
