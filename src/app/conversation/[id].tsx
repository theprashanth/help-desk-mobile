import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, FlatList, Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GifSheet } from '../../components/GifSheet';
import { Header, HeaderPill } from '../../components/Header';
import { MessageItem } from '../../components/MessageItem';
import { absUrl } from '../../lib/api';
import { loadConversation, loadMessages, markSeen, sendMessage, uploadImage } from '../../lib/conversation';
import { customerName, isSnoozed } from '../../lib/format';
import { priorityMeta } from '../../lib/priority';
import { setViewingConversation } from '../../lib/socket';
import { useApp } from '../../lib/store';
import type { Attachment, Message } from '../../lib/types';
import { colors } from '../../theme';

const EMPTY: Message[] = [];

export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const conv = useApp(s => s.conversations[id]);
  const messages = useApp(s => s.messages[id] || EMPTY);
  const loaded = useApp(s => !!s.messages[id]);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [note, setNote] = useState(false);
  const [pending, setPending] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [gifOpen, setGifOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  // The bottom safe area matters whenever the on-screen keyboard isn't up (a focused box with a hardware
  // keyboard shows none), otherwise Reply sits in the screen's rounded corner
  const [keyboardUp, setKeyboardUp] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardUp(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardUp(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  useEffect(() => {
    setViewingConversation(id);
    loadMessages(id).catch(e => setError(e.message));
    if (!conv) loadConversation(id).catch(e => setError(e.message));
    return () => setViewingConversation(null);
  }, [id]);

  // New customer messages while open: mark them seen
  const lastId = messages.length ? messages[messages.length - 1].id : null;
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (last && last.sender.type === 'customer') markSeen(id);
  }, [lastId]);

  const name = customerName(conv?.customer);
  const data = useMemo(() => messages.slice().reverse(), [messages]);

  const send = async () => {
    const body = text.trim();
    if (!body && !pending.length) return;
    const atts = pending;
    setText(''); setPending([]);
    try { await sendMessage(id, body, atts, note); }
    catch (e: any) { Alert.alert('Not sent', e.message); }
  };

  const retry = useCallback((m: Message) => {
    sendMessage(id, m.content, m.attachments || [], m.isInternalNote, m).catch(e => Alert.alert('Not sent', e.message));
  }, [id]);

  const pickPhoto = async (source: 'camera' | 'library') => {
    try {
      // The photo library picker needs no permission; the camera does
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) { Alert.alert('Camera access needed', 'Allow camera access in Settings to take photos.'); return; }
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
      const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets?.length) return;
      const a = res.assets[0];
      setUploading(true);
      const att = await uploadImage(a.uri, a.fileName || undefined, a.mimeType || undefined);
      setPending(p => [...p, att]);
    } catch (e: any) {
      Alert.alert('Upload failed', e.message);
    } finally {
      setUploading(false);
    }
  };

  const photoMenu = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions({ options: ['Take photo', 'Choose from library', 'Cancel'], cancelButtonIndex: 2 },
        i => { if (i === 0) pickPhoto('camera'); if (i === 1) pickPhoto('library'); });
    } else {
      Alert.alert('Add a photo', undefined, [{ text: 'Take photo', onPress: () => pickPhoto('camera') }, { text: 'Choose from library', onPress: () => pickPhoto('library') }, { text: 'Cancel', style: 'cancel' }]);
    }
  };

  const canSend = !!text.trim() || pending.length > 0;
  const status = !conv ? '' : conv.status === 'closed' || conv.status === 'resolved' ? 'Closed' : isSnoozed(conv) ? 'Snoozed' : '';

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <Header back align="left"
        title={
          <View>
            <Text style={s.title} numberOfLines={1}>{name}</Text>
            {status || priorityMeta(conv?.priority) || conv?.starred ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 }}>
                {conv?.starred ? <Ionicons name="star" size={12} color="#FDE047" /> : null}
                {priorityMeta(conv?.priority) ? <><Ionicons name="flag" size={12} color="#fff" /><Text style={s.subtitle}>{priorityMeta(conv?.priority)!.label}</Text></> : null}
                {status ? <Text style={s.subtitle} numberOfLines={1}>{status}</Text> : null}
              </View>
            ) : null}
          </View>
        }
        onTitlePress={conv ? () => router.push(`/profile/${conv.customer.id}`) : undefined}
        right={<HeaderPill label="Actions" onPress={() => router.push(`/actions/${id}`)} />}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {!loaded ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>{error ? <Text style={s.error}>{error}</Text> : <ActivityIndicator />}</View>
        ) : (
          <FlatList
            inverted
            data={data}
            keyExtractor={m => m.id}
            renderItem={({ item }) => <MessageItem m={item} customer={conv?.customer} onRetry={retry} />}
            contentContainerStyle={{ paddingVertical: 12 }}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={[s.error, { color: colors.sub, transform: [{ scaleY: -1 }] }]}>No messages yet</Text>}
          />
        )}

        <View style={[s.composer, note && s.composerNote, { paddingBottom: keyboardUp ? 8 : Math.max(insets.bottom, 8) }]}>
          {pending.length || uploading ? (
            <View style={s.pendingRow}>
              {pending.map((a, i) => (
                <View key={i}>
                  <Image source={{ uri: absUrl(a.url) }} style={s.thumb} />
                  <Pressable style={s.remove} onPress={() => setPending(p => p.filter((_, j) => j !== i))} hitSlop={8}>
                    <Ionicons name="close" size={12} color="#fff" />
                  </Pressable>
                </View>
              ))}
              {uploading ? <View style={[s.thumb, { alignItems: 'center', justifyContent: 'center' }]}><ActivityIndicator /></View> : null}
            </View>
          ) : null}
          <TextInput
            style={s.input} value={text} onChangeText={setText} multiline
            placeholder={note ? 'Add an internal note...' : `Reply to ${name}...`} placeholderTextColor={colors.faint}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} testID="reply-input"
          />
          <View style={s.tools}>
            <Pressable onPress={() => setNote(n => !n)} style={s.tool} hitSlop={6} accessibilityLabel={note ? 'Switch to reply' : 'Switch to note'} testID="toggle-note">
              <Text style={[s.aa, note && { color: '#B7791F' }]}>Aa</Text>
              {note ? <Text style={s.noteChip}>Note</Text> : null}
            </Pressable>
            <Pressable onPress={() => setGifOpen(true)} style={s.tool} hitSlop={6} accessibilityLabel="GIF"><Text style={s.gif}>GIF</Text></Pressable>
            <Pressable onPress={photoMenu} style={s.tool} hitSlop={6} accessibilityLabel="Photo"><Ionicons name="image-outline" size={27} color={colors.sub} /></Pressable>
            <View style={{ flex: 1 }} />
            <Pressable onPress={send} disabled={!canSend} hitSlop={8} style={s.send} testID="send">
              <Text style={[s.sendText, note && { color: '#B7791F' }, !canSend && { color: colors.faint }]}>{note ? 'Add note' : 'Reply'}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
      <GifSheet visible={gifOpen} onClose={() => setGifOpen(false)}
        onPick={(url, title) => { setGifOpen(false); setPending(p => [...p, { name: `${title || 'GIF'}.gif`, url, type: 'image' }]); }} />
    </View>
  );
}

const s = StyleSheet.create({
  title: { color: '#fff', fontSize: 19, fontWeight: '500' },
  subtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 1 },
  error: { textAlign: 'center', color: colors.danger, padding: 20 },
  composer: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingHorizontal: 16, paddingTop: 12, backgroundColor: '#fff' },
  composerNote: { backgroundColor: '#FFFBEA' },
  input: { fontSize: 18, maxHeight: 140, minHeight: 40, paddingVertical: 6, color: colors.text },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 22, marginTop: 10, paddingBottom: 4 },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36 },
  aa: { color: colors.primary, fontSize: 24 },
  noteChip: { fontSize: 12, fontWeight: '700', color: '#8A5A00', backgroundColor: colors.noteBubble, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden' },
  gif: { color: colors.sub, fontSize: 21, fontWeight: '400' },
  send: { paddingHorizontal: 6, marginRight: 4, height: 36, justifyContent: 'center' },
  sendText: { color: colors.primary, fontSize: 18 },
  pendingRow: { flexDirection: 'row', gap: 8, marginBottom: 6, flexWrap: 'wrap' },
  thumb: { width: 64, height: 64, borderRadius: 10, backgroundColor: '#eee' },
  remove: { position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: 10, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center' },
});
