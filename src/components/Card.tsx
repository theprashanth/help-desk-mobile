import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function Card({ title, right, children }: { title?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ marginTop: 18 }}>
      {title ? <View style={s.cardHead}><Text style={s.cardTitle}>{title}</Text>{right}</View> : null}
      <View style={s.card}>{children}</View>
    </View>
  );
}

export function Field({ label, value, last, copy }: { label: string; value?: string | number | boolean | null; last?: boolean; copy?: boolean }) {
  const empty = value === undefined || value === null || value === '';
  const shown = empty ? '—' : String(value);
  const [copied, setCopied] = useState(false);
  const canCopy = copy && !empty;
  const doCopy = async () => {
    await Clipboard.setStringAsync(shown);
    Haptics.selectionAsync().catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <Pressable onPress={canCopy ? doCopy : undefined} disabled={!canCopy} accessibilityHint={canCopy ? `Copies the ${label.toLowerCase()}` : undefined}
      style={({ pressed }) => [s.field, last && { borderBottomWidth: 0 }, pressed && canCopy && { backgroundColor: '#F6F7F9' }]}>
      <Text style={s.fieldLabel}>{label}</Text>
      <Text style={[s.fieldValue, canCopy && { color: colors.primary }]} selectable={!canCopy} numberOfLines={2}>{copied ? 'Copied' : shown}</Text>
      {canCopy ? <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={16} color={copied ? colors.reopen : colors.primary} style={{ marginLeft: 8, alignSelf: 'center' }} /> : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, marginHorizontal: 6 },
  cardTitle: { fontSize: 13, fontWeight: '700', color: colors.sub, letterSpacing: 0.4, textTransform: 'uppercase' },
  card: { backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden' },
  field: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  fieldLabel: { width: 110, color: colors.sub, fontSize: 14 },
  fieldValue: { flex: 1, color: colors.text, fontSize: 14, textAlign: 'right' },
});
