import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { activityAt, customerName, plain, timeAgo } from '../lib/format';
import type { Conversation } from '../lib/types';
import { colors } from '../theme';
import { Avatar } from './Avatar';

function RowInner({ c, onPress }: { c: Conversation; onPress: () => void }) {
  const name = customerName(c.customer);
  const unread = c.unreadCountAgent > 0;
  const fromTeam = c.lastMessageFrom === 'team';
  const snippet = plain(c.lastMessageSnippet) || (c.title ? c.title : 'No messages yet');
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: '#F6F7F9' }]} testID={`conv-${c.id}`}>
      <Avatar name={name} seed={c.customer.id} size={44} />
      <View style={s.body}>
        <View style={s.top}>
          <Text numberOfLines={1} style={[s.name, unread && s.bold]}>{name}</Text>
          <Text style={[s.time, unread && { color: colors.primary, fontWeight: '700' }]}>{timeAgo(activityAt(c))}</Text>
        </View>
        <View style={s.previewRow}>
          {fromTeam ? <View style={s.bar} /> : null}
          <Text numberOfLines={2} style={[s.preview, unread && { color: colors.text, fontWeight: '600' }]}>
            {fromTeam ? <Text style={s.you}>You: </Text> : null}{snippet}
          </Text>
          {unread ? <View style={s.dot} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

export const ConversationRow = memo(RowInner, (a, b) => a.c === b.c);

const s = StyleSheet.create({
  row: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff' },
  body: { flex: 1, marginLeft: 12 },
  top: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1, fontSize: 16, color: colors.text, fontWeight: '500' },
  bold: { fontWeight: '800' },
  time: { fontSize: 13, color: colors.faint, marginLeft: 8 },
  previewRow: { flexDirection: 'row', marginTop: 3, alignItems: 'stretch' },
  bar: { width: 3, borderRadius: 2, backgroundColor: colors.primary, marginRight: 8 },
  preview: { flex: 1, fontSize: 14, color: colors.sub, lineHeight: 19 },
  you: { color: colors.text, fontWeight: '600' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary, alignSelf: 'center', marginLeft: 8 },
});
