import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { matchesState, matchesView } from '../lib/format';
import { useApp } from '../lib/store';
import { colors } from '../theme';
import { Sheet, SheetRow } from './Sheet';

export type ViewDef = { id: string; label: string; icon: keyof typeof Ionicons.glyphMap };

export function useViews(): ViewDef[] {
  const teams = useApp(s => s.teams);
  return [
    { id: 'yours', label: 'Your inbox', icon: 'person-circle-outline' },
    { id: 'mentions', label: 'Mentions', icon: 'at' },
    { id: 'created', label: 'Created by you', icon: 'create-outline' },
    { id: 'all', label: 'All', icon: 'file-tray-full-outline' },
    { id: 'unassigned', label: 'Unassigned', icon: 'help-circle-outline' },
    ...teams.map(t => ({ id: `team:${t.id}`, label: `${t.emoji ? t.emoji + ' ' : ''}${t.name}`, icon: 'people-outline' as const })),
  ];
}

export function viewLabel(views: ViewDef[], id: string) {
  const v = views.find(x => x.id === id);
  return v ? v.label.replace(/^Your inbox$/, 'You') : 'All';
}

export function ViewPicker({ visible, onClose, value, onChange }: { visible: boolean; onClose: () => void; value: string; onChange: (v: string) => void }) {
  const views = useViews();
  const conversations = useApp(s => s.conversations);
  const me = useApp(s => s.agent?.id);
  const mentionIds = useApp(s => s.mentionIds);
  const list = Object.values(conversations);
  const now = Date.now();
  return (
    <Sheet visible={visible} onClose={onClose} title="Inboxes">
      {views.map(v => {
        const n = list.filter(c => matchesView(c, v.id, me, mentionIds) && matchesState(c, 'open', now)).length;
        const on = v.id === value;
        return (
          <SheetRow key={v.id} label={v.label} selected={on}
            icon={<Ionicons name={v.icon} size={22} color={on ? colors.primary : colors.sub} />}
            right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={{ color: colors.sub, fontSize: 15 }}>{n}</Text>
              {on ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
            </View>}
            onPress={() => { onChange(v.id); onClose(); }} />
        );
      })}
    </Sheet>
  );
}
