import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { absUrl, FIXED_SERVER } from '../lib/api';
import { signIn, signInWithCode } from '../lib/session';
import { useApp } from '../lib/store';
import { colors } from '../theme';

export default function SignIn() {
  const insets = useSafeAreaInsets();
  const savedServer = useApp(s => s.server);
  const brand = useApp(s => s.brand);
  const [server, setServer] = useState(savedServer);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<string | null>(null); // set when the account has two-factor sign-in
  const [code, setCode] = useState('');

  const submit = async () => {
    if ((!FIXED_SERVER && !server.trim()) || !email.trim() || !password) {
      setError(FIXED_SERVER ? 'Fill in your email and password.' : 'Fill in the server address, email and password.'); return;
    }
    setBusy(true); setError(null);
    try {
      const next = await signIn(server, email, password);
      if (next) { setTicket(next.ticket); setCode(''); }
    }
    catch (e: any) { setError(e.message || 'Sign in failed'); }
    finally { setBusy(false); }
  };

  const submitCode = async () => {
    if (!ticket) return;
    if (!code.trim()) { setError('Enter the code from your authenticator app.'); return; }
    setBusy(true); setError(null);
    try { await signInWithCode(ticket, code); }
    catch (e: any) {
      // The ticket lasts a few minutes; after that, start again from the password
      if (/start again/i.test(e.message || '')) { setTicket(null); setPassword(''); }
      setError(e.message || 'Sign in failed');
    }
    finally { setBusy(false); }
  };

  const back = () => { setTicket(null); setCode(''); setPassword(''); setError(null); };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.header }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[s.wrap, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        {brand?.logo
          ? <View style={[s.logo, s.logoImageWrap]}><Image source={{ uri: absUrl(brand.logo) }} style={s.logoImage} contentFit="contain" /></View>
          : <View style={s.logo}><Ionicons name="chatbubbles" size={32} color="#fff" /></View>}
        {brand?.name ? <Text style={s.brand}>{brand.name}</Text> : null}
        <Text style={s.tag}>Sign in to your team inbox</Text>

        {ticket ? (
          <View style={s.card}>
            <Text style={s.title}>Two-factor sign-in</Text>
            <Text style={s.body}>Enter the 6-digit code from your authenticator app. Lost your phone? Use one of your backup codes.</Text>
            <Text style={s.label}>Code</Text>
            <TextInput style={[s.input, s.codeInput]} value={code} onChangeText={setCode} autoFocus autoCapitalize="none" autoCorrect={false}
              keyboardType="default" textContentType="oneTimeCode" autoComplete="one-time-code" placeholder="123456"
              placeholderTextColor={colors.faint} onSubmitEditing={submitCode} returnKeyType="go" maxLength={20} testID="code" />

            {error ? <Text style={s.error}>{error}</Text> : null}

            <Pressable onPress={submitCode} disabled={busy} style={({ pressed }) => [s.button, (pressed || busy) && { opacity: 0.8 }]} testID="verify">
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>Verify</Text>}
            </Pressable>
            <Pressable onPress={back} disabled={busy} style={s.link}><Text style={s.linkText}>Back</Text></Pressable>
          </View>
        ) : (
          <View style={s.card}>
            {FIXED_SERVER ? null : (
              <>
                <Text style={s.label}>Server address</Text>
                <TextInput style={s.input} value={server} onChangeText={setServer} autoCapitalize="none" autoCorrect={false}
                  keyboardType="url" placeholder="https://help.yourcompany.com" placeholderTextColor={colors.faint} testID="server" />
                <Text style={s.hint}>On a phone, use your live address or this computer's network address — not localhost.</Text>
              </>
            )}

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
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 22, alignItems: 'stretch' },
  logo: { alignSelf: 'center', width: 64, height: 64, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  logoImageWrap: { backgroundColor: '#fff', overflow: 'hidden' },
  logoImage: { width: 48, height: 48 },
  brand: { color: '#fff', fontSize: 26, fontWeight: '800', textAlign: 'center', marginTop: 14 },
  tag: { color: 'rgba(255,255,255,0.85)', fontSize: 15, textAlign: 'center', marginTop: 4, marginBottom: 28 },
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 20 },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  body: { fontSize: 14, color: colors.sub, marginTop: 6, lineHeight: 20 },
  codeInput: { fontSize: 22, letterSpacing: 4, textAlign: 'center' },
  link: { alignItems: 'center', paddingVertical: 12, marginTop: 4 },
  linkText: { color: colors.primary, fontSize: 15, fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '600', color: colors.sub, marginTop: 12, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, color: colors.text },
  hint: { fontSize: 12, color: colors.faint, marginTop: 6 },
  error: { color: colors.danger, marginTop: 14, fontSize: 14 },
  button: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 20 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
