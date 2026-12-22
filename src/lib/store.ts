import Constants from 'expo-constants';
import { useSyncExternalStore } from 'react';
import type { Agent, Conversation, Message, SnoozePreset, Team } from './types';

/** Tiny app-wide store (no extra library): set() merges, useApp(selector) re-renders on change. */
export interface AppState {
  ready: boolean;              // finished reading the saved sign-in
  server: string;              // e.g. http://localhost:3000
  token: string | null;
  agent: Agent | null;
  conversations: Record<string, Conversation>;
  loadedConversations: boolean;
  /** Closed tab paging, per inbox view and order: where the next page starts (null = all loaded). */
  closedPages: Record<string, { cursor: string | null; loading?: boolean }>;
  messages: Record<string, Message[]>;
  agents: Agent[];
  teams: Team[];
  snoozePresets: SnoozePreset[];
  mentionIds: string[];
  tagNames: string[];
  socketConnected: boolean;
  prefs: { sound: boolean; vibrate: boolean };
  brand: Brand | null;         // workspace name and logo (Settings › Messenger in the dashboard)
}

export interface Brand { name: string; logo?: string }

let state: AppState = {
  ready: false,
  server: String((Constants.expoConfig?.extra as any)?.serverUrl || '').trim().replace(/\/+$/, '') || 'http://localhost:3000',
  token: null,
  agent: null,
  conversations: {},
  loadedConversations: false,
  closedPages: {},
  messages: {},
  agents: [],
  teams: [],
  snoozePresets: [],
  mentionIds: [],
  tagNames: [],
  socketConnected: false,
  prefs: { sound: true, vibrate: true },
  brand: null,
};

const listeners = new Set<() => void>();

export const getState = () => state;
export function setState(patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  const p = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...p };
  listeners.forEach(l => l());
}
export function subscribe(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
export function useApp<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}

// ── Helpers used by screens and the socket ──
export function upsertConversation(c: Conversation) {
  setState(s => {
    const prev = s.conversations[c.id];
    // List-only field the single-conversation payloads don't carry
    const merged = { ...prev, ...c, lastMessageFrom: c.lastMessageFrom ?? prev?.lastMessageFrom, lastMessageAt: c.lastMessageAt ?? prev?.lastMessageAt, lastMessageBy: c.lastMessageBy ?? prev?.lastMessageBy };
    return { conversations: { ...s.conversations, [c.id]: merged } };
  });
}
export function removeConversation(id: string) {
  setState(s => {
    const next = { ...s.conversations };
    delete next[id];
    return { conversations: next };
  });
}
export function patchConversation(id: string, patch: Partial<Conversation>) {
  setState(s => (s.conversations[id] ? { conversations: { ...s.conversations, [id]: { ...s.conversations[id], ...patch } } } : {}));
}
export function setMessages(conversationId: string, list: Message[]) {
  setState(s => ({ messages: { ...s.messages, [conversationId]: list } }));
}
/** Add or replace a message (matched by id, or by a pending local copy with the same text). */
export function addMessage(m: Message) {
  setState(s => {
    const list = s.messages[m.conversationId];
    if (!list) return {};
    if (list.some(x => x.id === m.id)) return { messages: { ...s.messages, [m.conversationId]: list.map(x => (x.id === m.id ? m : x)) } };
    const pendingIdx = list.findIndex(x => x.pending && x.sender.type === m.sender.type && x.sender.id === m.sender.id && x.content === m.content && x.isInternalNote === m.isInternalNote);
    if (pendingIdx >= 0) {
      const next = list.slice();
      next[pendingIdx] = m;
      return { messages: { ...s.messages, [m.conversationId]: next } };
    }
    return { messages: { ...s.messages, [m.conversationId]: [...list, m] } };
  });
}
export function replaceMessage(conversationId: string, localId: string, m: Message | null) {
  setState(s => {
    const list = s.messages[conversationId];
    if (!list) return {};
    // The socket may already have delivered the real one
    const already = !!m && m.id !== localId && list.some(x => x.id === m.id);
    const next = list.flatMap(x => (x.id === localId ? (m && !already ? [m] : []) : [x]));
    return { messages: { ...s.messages, [conversationId]: next } };
  });
}
