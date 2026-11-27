import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

/** A panel that slides up from the bottom; tap outside to close. */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[s.panel, { paddingBottom: insets.bottom + 12 }]}>
        <View style={s.grabber} />
        {title ? <Text style={s.title}>{title}</Text> : null}
        <ScrollView bounces={false} style={{ maxHeight: 520 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </View>
    </Modal>
  );
}

export function SheetRow({ label, sub, right, onPress, selected, destructive, icon }: {
  label: string; sub?: string; right?: ReactNode; onPress?: () => void; selected?: boolean; destructive?: boolean; icon?: ReactNode;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: '#F3F4F6' }]}>
      {icon ? <View style={{ marginRight: 12 }}>{icon}</View> : null}
      <View style={{ flex: 1 }}>
        <Text style={[s.label, selected && { color: colors.primary, fontWeight: '700' }, destructive && { color: colors.danger }]}>{label}</Text>
        {sub ? <Text style={s.sub}>{sub}</Text> : null}
      </View>
      {right}
    </Pressable>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  panel: { backgroundColor: '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingTop: 8 },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#D1D5DB', marginBottom: 8 },
  title: { fontSize: 16, fontWeight: '700', textAlign: 'center', marginBottom: 6, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14 },
  label: { fontSize: 16, color: colors.text },
  sub: { fontSize: 13, color: colors.sub, marginTop: 2 },
});
