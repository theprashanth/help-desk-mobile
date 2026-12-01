import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { priorityMeta } from '../lib/priority';
import { activityAt, customerName, plain, timeAgoLong } from '../lib/format';
import type { Conversation } from '../lib/types';
import { colors } from '../theme';
import { Avatar } from './Avatar';

/** Intercom-style row: avatar + name + "25m ago" on top, the preview underneath across the full width. */
function RowInner({ c, onPress }: { c: Conversation; onPress: () => void }) {
  const name = customerName(c.customer);
  const unread = c.unreadCountAgent > 0;
  const fromTeam = c.lastMessageFrom === 'team';
  const pri = priorityMeta(c.priority);
  const snippet = plain(c.lastMessageSnippet) || (c.title ? c.title : 'No messages yet');
  const hasAttachment = /attachment|\.(png|jpe?g|gif|pdf)\b/i.test(c.lastMessageSnippet || '');
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: '#F6F7F9' }]} testID={`conv-${c.id}`}>
      <View style={s.top}>
        <Avatar name={name} seed={c.customer.id} size={46} />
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
          {fromTeam ? 'You: ' : ''}{snippet}
        </Text>
        {hasAttachment ? <Ionicons name="attach" size={22} color={colors.faint} style={s.clip} /> : null}
        {unread ? <View style={s.dot} /> : null}
      </View>
    </Pressable>
  );
}

export const ConversationRow = memo(RowInner, (a, b) => a.c === b.c);

const s = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16, backgroundColor: '#fff' },
  top: { flexDirection: 'row', alignItems: 'flex-start' },
  name: { flex: 1, fontSize: 17, fontWeight: '500', color: colors.text, marginLeft: 14, lineHeight: 22, marginTop: 1 },
  bold: { fontWeight: '700' },
  right: { alignItems: 'flex-end', marginLeft: 10 },
  badges: { flexDirection: 'row', gap: 6, marginTop: 6 },
  time: { fontSize: 15, color: colors.sub, marginTop: 2 },
  previewRow: { flexDirection: 'row', marginTop: 10, alignItems: 'stretch' },
  clip: { alignSelf: 'flex-end', marginLeft: 8, transform: [{ rotate: '45deg' }] },
  bar: { width: 2.5, borderRadius: 2, backgroundColor: colors.primary, marginRight: 12 },
  preview: { flex: 1, fontSize: 16, color: colors.sub, lineHeight: 22 },
  previewUnread: { color: colors.text, fontWeight: '600' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary, alignSelf: 'center', marginLeft: 10 },
});
