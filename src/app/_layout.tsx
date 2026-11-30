import { Redirect, useSegments } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { listenForNotificationTaps } from '../lib/push';
import { restoreSession } from '../lib/session';
import { useApp } from '../lib/store';
import { colors } from '../theme';

export default function RootLayout() {
  const ready = useApp(s => s.ready);
  const token = useApp(s => s.token);
  const segments = useSegments();

  useEffect(() => { restoreSession(); }, []);
  useEffect(() => (ready && token ? listenForNotificationTaps() : undefined), [ready, !!token]);

  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: colors.header, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#fff" /></View>;
  }
  const onSignIn = segments[0] === 'sign-in';

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        {!token && !onSignIn ? <Redirect href="/sign-in" /> : null}
        {token && onSignIn ? <Redirect href="/" /> : null}
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="sign-in" options={{ animation: 'fade' }} />
          <Stack.Screen name="search" options={{ animation: 'fade' }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
