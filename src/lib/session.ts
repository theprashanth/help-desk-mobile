import * as SecureStore from 'expo-secure-store';
import { api, APP_ID, FIXED_SERVER, normalizeServer, setUnauthorizedHandler } from './api';
import { registerForPush, unregisterForPush } from './push';
import { connectSocket, disconnectSocket } from './socket';
import { getState, setState, type Brand } from './store';
import type { Agent, Conversation, SnoozePreset, Team } from './types';

const K = { server: 'server', token: 'token', agent: 'agent', prefs: 'prefs', brand: 'brand' };

/** Read the saved sign-in (if any) when the app starts. */
export async function restoreSession() {
  try {
    const [server, token, agentJson, prefsJson, brandJson] = await Promise.all([
      SecureStore.getItemAsync(K.server), SecureStore.getItemAsync(K.token),
      SecureStore.getItemAsync(K.agent), SecureStore.getItemAsync(K.prefs), SecureStore.getItemAsync(K.brand),
    ]);
    if (brandJson) setState({ brand: JSON.parse(brandJson) });
    const prefs = prefsJson ? { ...getState().prefs, ...JSON.parse(prefsJson) } : getState().prefs;
    setState({ server: FIXED_SERVER || server || getState().server, token: token || null, agent: agentJson ? JSON.parse(agentJson) : null, prefs });
    if (token) startSignedIn();
    else if (APP_ID) loadBrand(); // Sign in shows the logo before anyone has signed in
  } catch { /* nothing saved */ }
  setState({ ready: true });
}

type LoginAnswer = { token?: string; agent?: Agent; user?: Agent; twoFactorRequired?: boolean; ticket?: string };

/** Email and password. Returns a ticket when the account has two-factor sign-in on (then call signInWithCode). */
export async function signIn(serverInput: string, email: string, password: string): Promise<{ ticket: string } | null> {
  const server = FIXED_SERVER || normalizeServer(serverInput);
  const res = await api<LoginAnswer>('/auth/login', { body: { email: email.trim(), password }, server, token: null });
  if (res.twoFactorRequired && res.ticket) { setState({ server }); return { ticket: res.ticket }; }
  await finishSignIn(server, res);
  return null;
}

/** Second step: a 6-digit code from the authenticator app, or a backup code. */
export async function signInWithCode(ticket: string, code: string) {
  const server = getState().server;
  const res = await api<LoginAnswer>('/auth/login/2fa', { body: { ticket, code: code.replace(/\s+/g, '') }, server, token: null });
  await finishSignIn(server, res);
}

async function finishSignIn(server: string, res: LoginAnswer) {
  const agent = res.agent || res.user;
  if (!res.token || !agent) throw new Error('Unexpected answer from the server.');
  await Promise.all([
    SecureStore.setItemAsync(K.server, server),
    SecureStore.setItemAsync(K.token, res.token),
    SecureStore.setItemAsync(K.agent, JSON.stringify(agent)),
  ]);
  setState({ server, token: res.token, agent });
  startSignedIn();
}

export async function signOut() {
  unregisterForPush(); // uses the token, so it starts before it's cleared
  disconnectSocket();
  setState({ token: null, agent: null, conversations: {}, loadedConversations: false, messages: {}, agents: [], teams: [], mentionIds: [] });
  await Promise.all([SecureStore.deleteItemAsync(K.token), SecureStore.deleteItemAsync(K.agent)]);
}

export async function savePrefs(prefs: Partial<ReturnType<typeof getState>['prefs']>) {
  const next = { ...getState().prefs, ...prefs };
  setState({ prefs: next });
  await SecureStore.setItemAsync(K.prefs, JSON.stringify(next));
}

export async function saveAgent(agent: Agent) {
  setState({ agent });
  await SecureStore.setItemAsync(K.agent, JSON.stringify(agent));
}

setUnauthorizedHandler(() => { signOut(); });

function startSignedIn() {
  connectSocket();
  refreshConversations();
  refreshReferenceData();
  registerForPush();
}

/** Every conversation the inbox can show (views and tabs filter on the phone). */
export async function refreshConversations() {
  const list = await api<Conversation[]>('/tickets?status=open,waiting,resolved,closed');
  const map: Record<string, Conversation> = {};
  for (const c of list) map[c.id] = c;
  setState({ conversations: map, loadedConversations: true });
  api<{ mentions?: { conversationIds: string[] } }>('/inbox/counts')
    .then(r => setState({ mentionIds: r.mentions?.conversationIds || [] })).catch(() => {});
}

/** The workspace's name and logo, as the Messenger shows them (Settings › Messenger in the dashboard). Kept for the next launch. */
export async function loadBrand() {
  const { token } = getState();
  const path = token ? '/workspace/public' : APP_ID ? `/workspace/public?appId=${encodeURIComponent(APP_ID)}` : null;
  if (!path) return;
  try {
    const ws = await api<{ name?: string; messenger?: { logoUrl?: string } }>(path);
    if (!ws?.name) return;
    const brand: Brand = { name: ws.name, ...(ws.messenger?.logoUrl ? { logo: ws.messenger.logoUrl } : {}) };
    setState({ brand });
    await SecureStore.setItemAsync(K.brand, JSON.stringify(brand));
  } catch { /* keep the saved one */ }
}

export async function refreshReferenceData() {
  loadBrand();
  const [profile, agents, teams, ws] = await Promise.all([
    api<Agent>('/auth/profile').catch(() => null),
    api<Agent[]>('/auth/agents').catch(() => [] as Agent[]),
    api<Team[]>('/teams').catch(() => [] as Team[]),
    api<{ snoozeOptions?: SnoozePreset[] }>('/workspace').catch(() => null),
  ]);
  api<{ name: string }[]>('/tags').then(t => setState({ tagNames: Array.isArray(t) ? t.map(x => x.name) : [] })).catch(() => {});
  if (profile && profile.id) saveAgent({ ...getState().agent, ...profile });
  setState({ agents: Array.isArray(agents) ? agents : [], teams: Array.isArray(teams) ? teams : [], snoozePresets: ws?.snoozeOptions || [] });
}
