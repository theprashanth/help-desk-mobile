import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { api } from '../lib/api';
import { activityAt, customerName, plain, timeAgo } from '../lib/format';
import type { ContactRow, Conversation } from '../lib/types';
import { colors } from '../theme';

type Result = { conversation: Conversation; matches: { field: string; label: string; snippet: string }[] };

/** Search customers (name, email) and conversations (message text). */
export default function Search() {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [people, setPeople] = useState<ContactRow[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setPeople([]); setResults([]); return; }
    const n = ++seq.current;
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const [p, r] = await Promise.all([
          api<{ rows: ContactRow[] }>(`/contacts?search=${encodeURIComponent(term)}&pageSize=10`),
          api<{ results: Result[] }>(`/search?q=${encodeURIComponent(term)}&limit=30`),
        ]);
        if (n !== seq.current) return;
        setPeople(p.rows || []); setResults(r.results || []); setError(null);
      } catch (e: any) { if (n === seq.current) setError(e.message); }
      finally { if (n === seq.current) setBusy(false); }
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={[s.top, { paddingTop: insets.top + 8 }]}>
        <View style={s.box}>
          <Ionicons name="search" size={18} color={colors.sub} />
          <TextInput style={s.input} value={q} onChangeText={setQ} autoFocus placeholder="Search people and messages"
            placeholderTextColor={colors.faint} autoCorrect={false} autoCapitalize="none" returnKeyType="search" clearButtonMode="while-editing" testID="search-input" />
        </View>
        <Pressable onPress={() => router.back()} hitSlop={8}><Text style={s.cancel}>Cancel</Text></Pressable>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: 40 }}>
        {busy ? <ActivityIndicator style={{ marginTop: 16 }} /> : null}
        {error ? <Text style={s.error}>{error}</Text> : null}
        {q.trim().length < 2 ? <Text style={s.hint}>Type a customer's name, email or words from a message.</Text> : null}
        {people.length ? <Text style={s.section}>PEOPLE</Text> : null}
        {people.map(p => (
          <Pressable key={p.id} style={({ pressed }) => [s.row, pressed && s.pressed]} onPress={() => router.push(`/profile/${encodeURIComponent(p.id)}`)}>
            <Avatar name={customerName(p)} seed={p.id} size={36} />
            <View style={s.body}>
              <Text style={s.name} numberOfLines={1}>{customerName(p)}</Text>
              <Text style={s.sub} numberOfLines={1}>{[p.email, p.companyName].filter(Boolean).join(' · ') || `${p.conversations} conversation${p.conversations === 1 ? '' : 's'}`}</Text>
            </View>
          </Pressable>
        ))}
        {results.length ? <Text style={s.section}>CONVERSATIONS</Text> : null}
        {results.map(({ conversation: c, matches }) => (
          <Pressable key={c.id} style={({ pressed }) => [s.row, pressed && s.pressed]} onPress={() => router.push(`/conversation/${c.id}`)}>
            <Avatar name={customerName(c.customer)} seed={c.customer.id} size={36} />
            <View style={s.body}>
              <View style={{ flexDirection: 'row' }}>
                <Text style={[s.name, { flex: 1 }]} numberOfLines={1}>{customerName(c.customer)}</Text>
                <Text style={s.sub}>{timeAgo(activityAt(c))}</Text>
              </View>
              <Text style={s.sub} numberOfLines={2}>{plain(matches[0]?.snippet || c.lastMessageSnippet).replace(/\*\*/g, '')}</Text>
            </View>
          </Pressable>
        ))}
        {!busy && q.trim().length >= 2 && !people.length && !results.length && !error ? <Text style={s.hint}>No matches for “{q.trim()}”.</Text> : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  top: { backgroundColor: colors.header, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingBottom: 12 },
  box: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 12, height: 40 },
  input: { flex: 1, fontSize: 16, color: colors.text },
  cancel: { color: '#fff', fontSize: 16, fontWeight: '600' },
  section: { fontSize: 12, fontWeight: '700', color: colors.sub, letterSpacing: 0.5, marginTop: 18, marginBottom: 4, marginLeft: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  pressed: { backgroundColor: '#F6F7F9' },
  body: { flex: 1, marginLeft: 12 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  sub: { fontSize: 13, color: colors.sub, marginTop: 2 },
  hint: { color: colors.sub, textAlign: 'center', marginTop: 30, paddingHorizontal: 30 },
  error: { color: colors.danger, textAlign: 'center', marginTop: 16 },
});
