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
  // An expired sign-in already signs out (the 401 handler); the inbox shows other errors when it refreshes
  // Failed first load: show the (empty) list anyway, so pull-to-refresh can try again
  refreshConversations().catch(() => setState({ loadedConversations: true }));
  refreshReferenceData().catch(() => {});
  Promise.resolve(registerForPush()).catch(() => {});
}

const PAGE_SIZE = 50;

/**
 * Open and snoozed conversations, all of them (the views and their counts filter on the phone).
 * Closed ones load a page at a time when the Closed tab is opened (loadClosedPage).
 */
export async function refreshConversations() {
  const list = await api<Conversation[]>('/tickets?status=open,waiting');
  const map: Record<string, Conversation> = {};
  for (const c of list) map[c.id] = c;
  setState({ conversations: map, loadedConversations: true, closedPages: {} });
  api<{ mentions?: { conversationIds: string[] } }>('/inbox/counts')
    .then(r => setState({ mentionIds: r.mentions?.conversationIds || [] })).catch(() => {});
}

/** The Closed tab's server filters for an inbox view (the same views the phone filters on). */
function viewQuery(view: string, me?: string): string {
  if (view === 'yours') return me ? `&assignedAgentId=${encodeURIComponent(me)}` : '';
  if (view === 'created') return '&createdBy=me';
  if (view === 'unassigned') return '&assignedAgentId=unassigned';
  if (view === 'mentions') return '&mentions=me';
  if (view.startsWith('team:')) return `&team=${encodeURIComponent(view.slice(5))}`;
  return '';
}

export const closedKey = (view: string, newestFirst: boolean) => `${view}|${newestFirst ? 'new' : 'old'}`;

/** The next 50 closed conversations for this view and order (the first 50 when none are loaded yet). */
export async function loadClosedPage(view: string, newestFirst: boolean) {
  const key = closedKey(view, newestFirst);
  const page = getState().closedPages[key];
  if (page?.loading || (page && page.cursor === null)) return;
  const setPage = (p: { cursor: string | null; loading?: boolean }) => setState(st => ({ closedPages: { ...st.closedPages, [key]: p } }));
  const cursor = page?.cursor || '0';
  setPage({ cursor, loading: true });
  try {
    const r = await api<Conversation[] | { items: Conversation[]; nextCursor: string | null }>(
      `/tickets?status=resolved,closed${viewQuery(view, getState().agent?.id)}&sort=last_activity&desc=${newestFirst}&limit=${PAGE_SIZE}&cursor=${cursor}`);
    // A server from before paging sends every closed conversation as a list
    const items = Array.isArray(r) ? r : r.items;
    setState(st => {
      const map = { ...st.conversations };
      for (const c of items) if (!map[c.id]) map[c.id] = c;
      return { conversations: map };
    });
    setPage({ cursor: Array.isArray(r) ? null : r.nextCursor });
  } catch (e) {
    setPage({ cursor, loading: false });
    throw e;
  }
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
