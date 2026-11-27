import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { signIn } from '../lib/session';
import { useApp } from '../lib/store';
import { colors } from '../theme';

export default function SignIn() {
  const insets = useSafeAreaInsets();
  const savedServer = useApp(s => s.server);
  const [server, setServer] = useState(savedServer);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!server.trim() || !email.trim() || !password) { setError('Fill in the server address, email and password.'); return; }
    setBusy(true); setError(null);
    try { await signIn(server, email, password); }
    catch (e: any) { setError(e.message || 'Sign in failed'); }
    finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.header }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[s.wrap, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <View style={s.logo}><Text style={s.logoText}>☕</Text></View>
        <Text style={s.brand}>Chai Shots</Text>
        <Text style={s.tag}>Sign in to your team inbox</Text>

        <View style={s.card}>
          <Text style={s.label}>Server address</Text>
          <TextInput style={s.input} value={server} onChangeText={setServer} autoCapitalize="none" autoCorrect={false}
            keyboardType="url" placeholder="https://help.yourcompany.com" placeholderTextColor={colors.faint} testID="server" />
          <Text style={s.hint}>On a phone, use your live address or this computer's network address — not localhost.</Text>

          <Text style={s.label}>Email</Text>
          <TextInput style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false}
            keyboardType="email-address" textContentType="username" autoComplete="email" placeholder="you@company.com" placeholderTextColor={colors.faint} testID="email" />

          <Text style={s.label}>Password</Text>
          <TextInput style={s.input} value={password} onChangeText={setPassword} secureTextEntry textContentType="password"
            autoComplete="password" placeholder="Password" placeholderTextColor={colors.faint} onSubmitEditing={submit} returnKeyType="go" testID="password" />

          {error ? <Text style={s.error}>{error}</Text> : null}

          <Pressable onPress={submit} disabled={busy} style={({ pressed }) => [s.button, (pressed || busy) && { opacity: 0.8 }]}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>Sign in</Text>}
          </Pressable>
          <Text style={s.hint}>You'll stay signed in on this device until you sign out.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 22, alignItems: 'stretch' },
  logo: { alignSelf: 'center', width: 64, height: 64, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: 32 },
  brand: { color: '#fff', fontSize: 26, fontWeight: '800', textAlign: 'center', marginTop: 14 },
  tag: { color: 'rgba(255,255,255,0.85)', fontSize: 15, textAlign: 'center', marginTop: 4, marginBottom: 28 },
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 20 },
  label: { fontSize: 13, fontWeight: '600', color: colors.sub, marginTop: 12, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, color: colors.text },
  hint: { fontSize: 12, color: colors.faint, marginTop: 6 },
  error: { color: colors.danger, marginTop: 14, fontSize: 14 },
  button: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 20 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
