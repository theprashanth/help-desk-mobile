import { Linking, Text, type TextStyle } from 'react-native';

/** Light markdown used by the help desk: **bold**, *italic*, `code`, [label](url) and bare links. */
const TOKEN = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\((?:https?:\/\/|mailto:)[^)\s]+\)|https?:\/\/[^\s)]+)/g;

export function RichText({ text, style, linkColor = '#1F5BFF' }: { text: string; style?: TextStyle; linkColor?: string }) {
  const clean = text.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  const parts = clean.split(TOKEN);
  return (
    <Text style={style} selectable>
      {parts.map((p, i) => {
        if (!p) return null;
        if (p.startsWith('**') && p.endsWith('**') && p.length > 4) return <Text key={i} style={{ fontWeight: '700' }}>{p.slice(2, -2)}</Text>;
        if (p.startsWith('`') && p.endsWith('`') && p.length > 2) return <Text key={i} style={{ fontFamily: 'Menlo', backgroundColor: 'rgba(0,0,0,0.06)' }}>{p.slice(1, -1)}</Text>;
        const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(p);
        if (link) return <Text key={i} style={{ color: linkColor, textDecorationLine: 'underline' }} onPress={() => Linking.openURL(link[2])}>{link[1]}</Text>;
        if (/^https?:\/\//.test(p)) return <Text key={i} style={{ color: linkColor, textDecorationLine: 'underline' }} onPress={() => Linking.openURL(p)}>{p}</Text>;
        if (p.startsWith('*') && p.endsWith('*') && p.length > 2) return <Text key={i} style={{ fontStyle: 'italic' }}>{p.slice(1, -1)}</Text>;
        return p;
      })}
    </Text>
  );
}
