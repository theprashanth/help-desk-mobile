import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';
import { api } from './api';
import { viewingConversationId } from './socket';

/**
 * Push notifications (customer wrote while the app is closed or in the background).
 * Needs: a real phone (simulators can't get push tokens) and an EAS project id in app.json
 * (`npx eas-cli@latest init` adds it). Without them this quietly does nothing.
 */
let currentToken: string | null = null;

// While the app is open: the in-app chime handles it, but still show a banner for other conversations
Notifications.setNotificationHandler({
  handleNotification: async n => {
    const convId = (n.request.content.data as any)?.conversationId;
    const here = !!convId && convId === viewingConversationId;
    return { shouldShowBanner: !here, shouldShowList: !here, shouldPlaySound: false, shouldSetBadge: false };
  },
});

function projectId(): string | undefined {
  return (Constants.expoConfig?.extra as any)?.eas?.projectId || (Constants as any).easConfig?.projectId;
}

/** Ask permission, get this phone's Expo push token and give it to the server. */
export async function registerForPush(): Promise<string | null> {
  try {
    if (!Device.isDevice) return null;
    const pid = projectId();
    if (!pid) { console.log('[push] no EAS projectId in app.json yet; skipping'); return null; }
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('messages', {
        name: 'Customer messages', importance: Notifications.AndroidImportance.HIGH, sound: 'default', vibrationPattern: [0, 250, 150, 250],
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return null;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: pid });
    await api('/auth/push-token', { body: { token, platform: Platform.OS } });
    currentToken = token;
    return token;
  } catch (e: any) {
    // Older servers don't have the endpoint (404) — that's fine
    console.log('[push] not registered:', e?.message || e);
    return null;
  }
}

/** Sign-out: stop pushes to this phone (call while the token is still valid). */
export async function unregisterForPush() {
  if (!currentToken) return;
  const token = currentToken;
  currentToken = null;
  await api('/auth/push-token', { method: 'DELETE', body: { token } }).catch(() => {});
}

function openFrom(response: Notifications.NotificationResponse | null) {
  const id = (response?.notification.request.content.data as any)?.conversationId;
  if (typeof id === 'string' && id) router.push(`/conversation/${id}`);
}

/** Tapping a notification opens that conversation (also when it launched the app). */
export function listenForNotificationTaps(): () => void {
  const sub = Notifications.addNotificationResponseReceivedListener(openFrom);
  // Defer so the router is mounted when the app was launched by the tap
  setTimeout(() => openFrom(Notifications.getLastNotificationResponse()), 300);
  return () => sub.remove();
}
