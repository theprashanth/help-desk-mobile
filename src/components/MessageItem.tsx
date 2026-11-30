import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { memo } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { absUrl } from '../lib/api';
import { customerName, deviceLabel, timeAgoLong } from '../lib/format';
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
    return <Text style={s.event}>{m.content}</Text>;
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
    const who = customer ? customerName(customer) : m.sender.name || 'Customer';
    return (
      <View style={s.row}>
        <View style={{ maxWidth: '84%' }}>
          <View style={s.withAvatar}>
            <View style={s.avatarLeft}><Avatar name={who} seed={customer?.id || m.sender.id} size={30} /></View>
            <View style={{ flexShrink: 1 }}>
              {hasText ? <View style={[s.bubble, s.customer]}><RichText text={m.content} style={s.text} /></View> : null}
              {atts.length ? <Attachments list={atts} align="left" /> : null}
            </View>
          </View>
          <Text style={[s.meta, { marginLeft: 42 }]}>Sent from {deviceLabel(m.metadata, customer?.session)}, {timeAgoLong(m.createdAt)}</Text>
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
          <Text style={s.meta}>{m.pending ? 'Sending…' : `${bot ? `${m.sender.name}, ` : ''}${timeAgoLong(m.createdAt)}. ${m.seen ? 'Seen' : 'Not seen yet'}`}</Text>
        )}
      </View>
      <View style={{ marginLeft: 10, alignSelf: 'flex-end', marginBottom: 22 }}>
        <Avatar name={m.sender.name || 'Team'} seed={m.sender.id} uri={m.sender.avatar || agentAvatar} size={30} />
      </View>
    </View>
  );
}

export const MessageItem = memo(MessageItemInner);

const s = StyleSheet.create({
  row: { flexDirection: 'row', paddingHorizontal: 12, marginVertical: 8 },
  withAvatar: { flexDirection: 'row', alignItems: 'center' },
  avatarLeft: { marginRight: 12 },
  bubble: { borderRadius: 12, paddingHorizontal: 18, paddingVertical: 14 },
  customer: { backgroundColor: colors.customerBubble },
  team: { backgroundColor: colors.teamBubble },
  note: { backgroundColor: colors.noteBubble, borderWidth: 1, borderColor: colors.noteBorder },
  noteLabel: { fontSize: 12, fontWeight: '700', color: '#92650C', marginBottom: 3 },
  text: { fontSize: 17, lineHeight: 24, color: colors.text },
  meta: { fontSize: 14, color: colors.faint, marginTop: 6, marginHorizontal: 2 },
  event: { textAlign: 'center', color: colors.sub, fontSize: 14, marginVertical: 10, paddingHorizontal: 24 },
  image: { width: 220, height: 220, borderRadius: 14, backgroundColor: '#eee' },
  file: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, maxWidth: 240 },
  fileName: { color: colors.primary, fontWeight: '600', flexShrink: 1 },
});
