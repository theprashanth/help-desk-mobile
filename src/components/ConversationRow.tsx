import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { activityAt, customerName, plain, timeAgoLong } from '../lib/format';
import type { Conversation } from '../lib/types';
import { colors } from '../theme';
import { Avatar } from './Avatar';

/** Intercom-style row: avatar + name + "25m ago" on top, the preview underneath across the full width. */
function RowInner({ c, onPress }: { c: Conversation; onPress: () => void }) {
  const name = customerName(c.customer);
  const unread = c.unreadCountAgent > 0;
  const fromTeam = c.lastMessageFrom === 'team';
  const snippet = plain(c.lastMessageSnippet) || (c.title ? c.title : 'No messages yet');
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: '#F6F7F9' }]} testID={`conv-${c.id}`}>
      <View style={s.top}>
        <Avatar name={name} seed={c.customer.id} size={46} />
        <Text numberOfLines={2} style={[s.name, unread && s.bold]}>{name}</Text>
        <Text style={[s.time, unread && { color: colors.primary, fontWeight: '600' }]}>{timeAgoLong(activityAt(c))}</Text>
      </View>
      <View style={s.previewRow}>
        {fromTeam ? <View style={s.bar} /> : null}
        <Text numberOfLines={2} style={[s.preview, unread && s.previewUnread]}>
          {fromTeam ? 'You: ' : ''}{snippet}
        </Text>
        {unread ? <View style={s.dot} /> : null}
      </View>
    </Pressable>
  );
}

export const ConversationRow = memo(RowInner, (a, b) => a.c === b.c);

const s = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16, backgroundColor: '#fff' },
  top: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1, fontSize: 17, color: colors.text, marginLeft: 14, lineHeight: 22 },
  bold: { fontWeight: '700' },
  time: { fontSize: 15, color: colors.faint, marginLeft: 10, alignSelf: 'flex-start', marginTop: 2 },
  previewRow: { flexDirection: 'row', marginTop: 12, alignItems: 'stretch' },
  bar: { width: 2.5, borderRadius: 2, backgroundColor: colors.primary, marginRight: 12 },
  preview: { flex: 1, fontSize: 16, color: colors.sub, lineHeight: 22 },
  previewUnread: { color: colors.text, fontWeight: '600' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary, alignSelf: 'center', marginLeft: 10 },
});
