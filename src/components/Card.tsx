import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function Card({ title, right, children }: { title?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ marginTop: 18 }}>
      {title ? <View style={s.cardHead}><Text style={s.cardTitle}>{title}</Text>{right}</View> : null}
      <View style={s.card}>{children}</View>
    </View>
  );
}

export function Field({ label, value, last }: { label: string; value?: string | number | boolean | null; last?: boolean }) {
  const shown = value === undefined || value === null || value === '' ? '—' : String(value);
  return (
    <View style={[s.field, last && { borderBottomWidth: 0 }]}>
      <Text style={s.fieldLabel}>{label}</Text>
      <Text style={s.fieldValue} selectable numberOfLines={2}>{shown}</Text>
    </View>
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
