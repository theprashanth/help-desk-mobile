import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { priorityMeta } from '../lib/priority';
import { useApp } from '../lib/store';
import { activityAt, customerName, plain, timeAgoLong } from '../lib/format';
import type { Conversation } from '../lib/types';
import { colors } from '../theme';
import { Avatar } from './Avatar';

/** Intercom-style row: avatar + name + "25m ago" on top, the preview underneath across the full width. */
function RowInner({ c, onPress }: { c: Conversation; onPress: () => void }) {
  const name = customerName(c.customer);
  const unread = c.unreadCountAgent > 0;
  const fromTeam = c.lastMessageFrom === 'team';
  const meId = useApp(st => st.agent?.id);
  const teammateIds = useApp(st => st.agents);
  const by = c.lastMessageBy;
  // "You:" only for your own messages; a teammate by first name; the bot / AI Agent by its full name
  const who = !fromTeam ? '' : !by ? 'You' : by.id === meId ? 'You'
    : teammateIds.some(a => a.id === by.id) ? (by.name || '').trim().split(/\s+/)[0] : (by.name || '').trim();
  const pri = priorityMeta(c.priority);
  const snippet = plain(c.lastMessageSnippet) || (c.title ? c.title : 'No messages yet');
  const hasAttachment = /attachment|\.(png|jpe?g|gif|pdf)\b/i.test(c.lastMessageSnippet || '');
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: '#F6F7F9' }]} testID={`conv-${c.id}`}>
      <View style={s.top}>
        <Avatar name={name} seed={c.customer.id} size={40} />
        <Text numberOfLines={2} style={[s.name, unread && s.bold]}>{name}</Text>
        <View style={s.right}>
          <Text style={[s.time, unread && { color: colors.primary, fontWeight: '600' }]}>{timeAgoLong(activityAt(c))}</Text>
          {pri || c.starred ? (
            <View style={s.badges}>
              {c.starred ? <Ionicons name="star" size={15} color="#EAB308" /> : null}
              {pri ? <Ionicons name="flag" size={15} color={pri.color} accessibilityLabel={`${pri.label} priority`} /> : null}
            </View>
          ) : null}
        </View>
      </View>
      <View style={s.previewRow}>
        {fromTeam ? <View style={s.bar} /> : null}
        <Text numberOfLines={2} style={[s.preview, unread && s.previewUnread]}>
          {who ? `${who}: ` : ''}{snippet}
        </Text>
        {hasAttachment ? <Ionicons name="attach" size={22} color={colors.faint} style={s.clip} /> : null}
        {unread ? <View style={s.dot} /> : null}
      </View>
    </Pressable>
  );
}

export const ConversationRow = memo(RowInner, (a, b) => a.c === b.c);

const s = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingTop: 13, paddingBottom: 14, backgroundColor: '#fff' },
  top: { flexDirection: 'row', alignItems: 'flex-start' },
  name: { flex: 1, fontSize: 16, fontWeight: '500', color: colors.text, marginLeft: 12, lineHeight: 20 },
  bold: { fontWeight: '700' },
  right: { alignItems: 'flex-end', marginLeft: 10 },
  badges: { flexDirection: 'row', gap: 6, marginTop: 4 },
  time: { fontSize: 14, color: colors.sub, marginTop: 1 },
  previewRow: { flexDirection: 'row', marginTop: 8, alignItems: 'stretch' },
  clip: { alignSelf: 'flex-end', marginLeft: 8, transform: [{ rotate: '45deg' }] },
  bar: { width: 2, borderRadius: 1, backgroundColor: colors.primary, marginRight: 12 },
  preview: { flex: 1, fontSize: 15, color: colors.sub, lineHeight: 19 },
  previewUnread: { color: colors.text, fontWeight: '600' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary, alignSelf: 'center', marginLeft: 10 },
});
