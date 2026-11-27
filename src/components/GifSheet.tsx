import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../lib/api';
import { colors } from '../theme';

type Gif = { id: string; title: string; preview: string; url: string };

/** GIF search (the server's GIPHY search). When it isn't set up, paste a GIF link instead. */
export function GifSheet({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (url: string, title: string) => void }) {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [gifs, setGifs] = useState<Gif[]>([]);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [link, setLink] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!visible) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setLoading(true);
      api<{ enabled: boolean; gifs: Gif[] }>(`/gifs?q=${encodeURIComponent(q)}`)
        .then(r => { setEnabled(r.enabled); setGifs(r.gifs || []); })
        .catch(() => setEnabled(false))
        .finally(() => setLoading(false));
    }, 300);
  }, [q, visible]);

  const w = (Dimensions.get('window').width - 16 * 2 - 8) / 2;
  const validLink = /^https?:\/\/\S+$/i.test(link.trim());

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, paddingTop: 12, paddingBottom: insets.bottom }}>
        <View style={s.top}>
          <Text style={s.title}>GIFs</Text>
          <Pressable onPress={onClose} hitSlop={10}><Text style={s.done}>Cancel</Text></Pressable>
        </View>
        {enabled === false ? (
          <View style={{ padding: 16 }}>
            <Text style={s.info}>GIF search isn't set up on your server (it needs a GIPHY key). Paste a GIF link instead:</Text>
            <TextInput style={s.input} value={link} onChangeText={setLink} placeholder="https://media.giphy.com/…/giphy.gif" autoCapitalize="none" autoCorrect={false} keyboardType="url" testID="gif-link" />
            <Pressable disabled={!validLink} onPress={() => { onPick(link.trim(), 'GIF'); setLink(''); }} style={[s.btn, !validLink && { opacity: 0.4 }]}>
              <Text style={s.btnText}>Add GIF</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <TextInput style={[s.input, { marginHorizontal: 16 }]} value={q} onChangeText={setQ} placeholder="Search GIFs" autoCorrect={false} clearButtonMode="while-editing" />
            {loading && !gifs.length ? <ActivityIndicator style={{ marginTop: 30 }} /> : null}
            <ScrollView contentContainerStyle={s.grid} keyboardShouldPersistTaps="handled">
              {gifs.map(g => (
                <Pressable key={g.id} onPress={() => onPick(g.url, g.title)}>
                  <Image source={{ uri: g.preview }} style={{ width: w, height: w * 0.75, borderRadius: 10, backgroundColor: '#eee' }} />
                </Pressable>
              ))}
            </ScrollView>
            <Text style={s.powered}>Powered by GIPHY</Text>
          </>
        )}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 10 },
  title: { fontSize: 18, fontWeight: '700' },
  done: { color: colors.primary, fontSize: 16, fontWeight: '600' },
  info: { color: colors.sub, fontSize: 14, marginBottom: 10, lineHeight: 20 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, marginBottom: 10 },
  btn: { backgroundColor: colors.primary, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 20 },
  powered: { textAlign: 'center', color: colors.faint, fontSize: 11, paddingVertical: 6 },
});
