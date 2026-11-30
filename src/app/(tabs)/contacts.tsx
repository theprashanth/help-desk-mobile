import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { Header } from '../../components/Header';
import { api } from '../../lib/api';
import { customerName, timeAgo } from '../../lib/format';
import type { ContactRow } from '../../lib/types';
import { colors } from '../../theme';
import { PILL_SPACE } from './_layout';

const PAGE = 50;

export default function Contacts() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<ContactRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  const load = useCallback(async (page: number, term: string) => {
    const n = ++seq.current;
    try {
      const r = await api<{ rows: ContactRow[]; total: number }>(`/contacts?search=${encodeURIComponent(term)}&sort=lastSeen&page=${page}&pageSize=${PAGE}`);
      if (n !== seq.current) return;
      setRows(prev => (page === 0 ? r.rows : [...prev, ...r.rows]));
      setTotal(r.total); setError(null);
    } catch (e: any) { if (n === seq.current) setError(e.message); }
    finally { if (n === seq.current) setLoading(false); }
  }, []);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => load(0, q.trim()), 250);
    return () => clearTimeout(t);
  }, [q, load]);

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <Header title="Contacts">
        <View style={s.box}>
          <Ionicons name="search" size={17} color={colors.sub} />
          <TextInput style={s.input} value={q} onChangeText={setQ} placeholder="Search name, email, phone" placeholderTextColor={colors.faint}
            autoCorrect={false} autoCapitalize="none" clearButtonMode="while-editing" />
        </View>
      </Header>
      <Text style={s.count}>{total} {total === 1 ? 'person' : 'people'}</Text>
      {error ? <Text style={s.error}>{error}</Text> : null}
      {loading && !rows.length ? <ActivityIndicator style={{ marginTop: 30 }} /> : (
        <FlatList
          data={rows}
          keyExtractor={r => r.id}
          contentContainerStyle={{ paddingBottom: PILL_SPACE }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(0, q.trim()); setRefreshing(false); }} />}
          onEndReached={() => { if (rows.length < total) load(Math.floor(rows.length / PAGE), q.trim()); }}
          onEndReachedThreshold={0.5}
          ItemSeparatorComponent={() => <View style={s.sep} />}
          ListEmptyComponent={<Text style={s.empty}>No people found</Text>}
          renderItem={({ item: p }) => (
            <Pressable style={({ pressed }) => [s.row, pressed && { backgroundColor: '#F6F7F9' }]} onPress={() => router.push(`/profile/${encodeURIComponent(p.id)}`)}>
              <Avatar name={customerName(p)} seed={p.id} size={40} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={s.name} numberOfLines={1}>{customerName(p)}</Text>
                <Text style={s.sub} numberOfLines={1}>{[p.email || p.phone, p.companyName, p.country].filter(Boolean).join(' · ') || '—'}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={s.sub}>{p.lastSeen ? timeAgo(p.lastSeen) : ''}</Text>
                {p.openConversations ? <Text style={s.open}>{p.openConversations} open</Text> : null}
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 12, height: 40, marginTop: 12 },
  input: { flex: 1, fontSize: 16, color: colors.text },
  count: { fontSize: 14, color: colors.sub, fontWeight: '600', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  sub: { fontSize: 13, color: colors.sub, marginTop: 2 },
  open: { fontSize: 12, color: colors.primary, fontWeight: '700', marginTop: 4 },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginLeft: 68 },
  empty: { textAlign: 'center', color: colors.sub, marginTop: 40 },
  error: { color: colors.danger, paddingHorizontal: 16, paddingTop: 8 },
});
