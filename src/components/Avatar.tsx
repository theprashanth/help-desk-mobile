import { Image } from 'expo-image';
import { Text, View } from 'react-native';
import { absUrl } from '../lib/api';
import { initials } from '../lib/format';
import { avatarColor } from '../theme';

export function Avatar({ name, seed, uri, size = 40 }: { name: string; seed?: string; uri?: string; size?: number }) {
  const src = absUrl(uri);
  if (src) return <Image source={{ uri: src }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#ddd' }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: avatarColor(seed || name), alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.38 }}>{initials(name)}</Text>
    </View>
  );
}
