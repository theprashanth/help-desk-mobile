import * as SecureStore from 'expo-secure-store';
import { api, normalizeServer, setUnauthorizedHandler } from './api';
import { registerForPush, unregisterForPush } from './push';
import { connectSocket, disconnectSocket } from './socket';
import { getState, setState } from './store';
import type { Agent, Conversation, SnoozePreset, Team } from './types';

const K = { server: 'server', token: 'token', agent: 'agent', prefs: 'prefs' };

/** Read the saved sign-in (if any) when the app starts. */
export async function restoreSession() {
  try {
    const [server, token, agentJson, prefsJson] = await Promise.all([
      SecureStore.getItemAsync(K.server), SecureStore.getItemAsync(K.token),
      SecureStore.getItemAsync(K.agent), SecureStore.getItemAsync(K.prefs),
    ]);
    const prefs = prefsJson ? { ...getState().prefs, ...JSON.parse(prefsJson) } : getState().prefs;
    setState({ server: server || getState().server, token: token || null, agent: agentJson ? JSON.parse(agentJson) : null, prefs });
    if (token) startSignedIn();
  } catch { /* nothing saved */ }
  setState({ ready: true });
}

export async function signIn(serverInput: string, email: string, password: string) {
  const server = normalizeServer(serverInput);
  const res = await api<{ token: string; agent?: Agent; user?: Agent }>('/auth/login', { body: { email: email.trim(), password }, server, token: null });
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

export async function refreshReferenceData() {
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
