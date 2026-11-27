import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { memo } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { absUrl } from '../lib/api';
import { deviceLabel, timeAgoLong } from '../lib/format';
import type { Attachment, Customer, Message } from '../lib/types';
import { colors } from '../theme';
import { Avatar } from './Avatar';
import { RichText } from './RichText';

const EVENT_TYPES = ['event', 'customer_event', 'merged_indicator', 'csat_request'];

function Attachments({ list, align }: { list: Attachment[]; align: 'left' | 'right' }) {
  return (
    <View style={{ gap: 6, alignItems: align === 'right' ? 'flex-end' : 'flex-start', marginTop: 4 }}>
      {list.map((a, i) => {
        const uri = absUrl(a.url)!;
        const isImage = a.type === 'image' || /\.(png|jpe?g|gif|webp|heic)(\?|$)/i.test(a.url);
        if (isImage) {
          return (
            <Pressable key={i} onPress={() => Linking.openURL(uri)}>
              <Image source={{ uri }} style={s.image} contentFit="cover" transition={150} />
            </Pressable>
          );
        }
        return (
          <Pressable key={i} onPress={() => Linking.openURL(uri)} style={s.file}>
            <Ionicons name={a.type === 'pdf' ? 'document-text-outline' : 'attach'} size={18} color={colors.primary} />
            <Text numberOfLines={1} style={s.fileName}>{a.name || 'File'}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function MessageItemInner({ m, customer, agentAvatar, onRetry }: { m: Message; customer?: Customer; agentAvatar?: string; onRetry?: (m: Message) => void }) {
  // Conversation events: small grey centred line
  if (m.sender.type === 'system' || EVENT_TYPES.includes(m.metadata?.type)) {
    return <Text style={s.event}>{m.content} · {timeAgoLong(m.createdAt)}</Text>;
  }
  const atts = m.attachments || [];
  const hasText = !!m.content?.trim();

  if (m.isInternalNote) {
    return (
      <View style={[s.row, { justifyContent: 'flex-end' }]}>
        <View style={{ maxWidth: '82%', alignItems: 'flex-end' }}>
          <View style={[s.bubble, s.note]}>
            <Text style={s.noteLabel}>Note · {m.sender.name}</Text>
            {hasText ? <RichText text={m.content} style={s.text} /> : null}
            {atts.length ? <Attachments list={atts} align="right" /> : null}
          </View>
          <Text style={s.meta}>{m.pending ? 'Sending…' : m.failed ? 'Not sent' : timeAgoLong(m.createdAt)}</Text>
        </View>
      </View>
    );
  }

  if (m.sender.type === 'customer') {
    return (
      <View style={s.row}>
        <View style={{ maxWidth: '82%' }}>
          {hasText ? <View style={[s.bubble, s.customer]}><RichText text={m.content} style={s.text} /></View> : null}
          {atts.length ? <Attachments list={atts} align="left" /> : null}
          <Text style={s.meta}>Sent from {deviceLabel(m.metadata, customer?.session)} · {timeAgoLong(m.createdAt)}</Text>
        </View>
      </View>
    );
  }

  // Team (teammate or bot)
  const bot = m.metadata?.type === 'bot' || m.metadata?.type === 'ai_agent';
  return (
    <View style={[s.row, { justifyContent: 'flex-end' }]}>
      <View style={{ maxWidth: '78%', alignItems: 'flex-end' }}>
        {hasText ? <View style={[s.bubble, s.team, m.failed && { opacity: 0.6 }]}><RichText text={m.content} style={s.text} /></View> : null}
        {atts.length ? <Attachments list={atts} align="right" /> : null}
        {m.failed ? (
          <Pressable onPress={() => onRetry?.(m)}><Text style={[s.meta, { color: colors.danger }]}>Not sent · Tap to retry</Text></Pressable>
        ) : (
          <Text style={s.meta}>{m.pending ? 'Sending…' : `${bot ? `${m.sender.name} · ` : ''}${timeAgoLong(m.createdAt)}${m.seen ? ' · Seen' : ''}`}</Text>
        )}
      </View>
      <View style={{ marginLeft: 8, alignSelf: 'flex-end', marginBottom: 18 }}>
        <Avatar name={m.sender.name || 'Team'} seed={m.sender.id} uri={m.sender.avatar || agentAvatar} size={26} />
      </View>
    </View>
  );
}

export const MessageItem = memo(MessageItemInner);

const s = StyleSheet.create({
  row: { flexDirection: 'row', paddingHorizontal: 12, marginVertical: 5 },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  customer: { backgroundColor: colors.customerBubble, borderBottomLeftRadius: 6 },
  team: { backgroundColor: colors.teamBubble, borderBottomRightRadius: 6 },
  note: { backgroundColor: colors.noteBubble, borderWidth: 1, borderColor: colors.noteBorder },
  noteLabel: { fontSize: 12, fontWeight: '700', color: '#92650C', marginBottom: 3 },
  text: { fontSize: 16, lineHeight: 22, color: colors.text },
  meta: { fontSize: 12, color: colors.faint, marginTop: 4, marginHorizontal: 4 },
  event: { textAlign: 'center', color: colors.faint, fontSize: 12, marginVertical: 8, paddingHorizontal: 30 },
  image: { width: 220, height: 220, borderRadius: 14, backgroundColor: '#eee' },
  file: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, maxWidth: 240 },
  fileName: { color: colors.primary, fontWeight: '600', flexShrink: 1 },
});
