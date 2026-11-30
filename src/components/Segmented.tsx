import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function Segmented<T extends string>({ value, options, onChange, dark }: {
  value: T; options: { key: T; label: string }[]; onChange: (v: T) => void; dark?: boolean;
}) {
  return (
    <View style={[s.wrap, dark && { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
      {options.map(o => {
        const on = o.key === value;
        return (
          <Pressable key={o.key} onPress={() => onChange(o.key)} style={[s.item, on && s.on]} accessibilityState={{ selected: on }}>
            <Text style={[s.text, dark && { color: 'rgba(255,255,255,0.9)' }, on && { color: dark ? colors.primary : colors.text, fontWeight: '600' }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', backgroundColor: '#E8E9ED', borderRadius: 22, padding: 3 },
  item: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 20 },
  on: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  text: { fontSize: 16, color: colors.sub, fontWeight: '500' },
});
