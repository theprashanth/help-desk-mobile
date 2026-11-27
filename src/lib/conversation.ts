import { api } from './api';
import { addMessage, getState, replaceMessage, setMessages, upsertConversation } from './store';
import type { Attachment, Conversation, Message } from './types';

export async function loadConversation(id: string) {
  const c = await api<Conversation>(`/tickets/${id}`);
  upsertConversation(c);
  return c;
}

export async function loadMessages(id: string) {
  const list = await api<Message[]>(`/messages/${id}`);
  setMessages(id, list);
  markSeen(id);
  return list;
}

export function markSeen(id: string) {
  api(`/messages/seen/${id}`, { method: 'PUT', body: { role: 'agent' } }).catch(() => {});
  const c = getState().conversations[id];
  if (c && c.unreadCountAgent) upsertConversation({ ...c, unreadCountAgent: 0 });
}

/** Send a reply or note: shows at once ("Sending…"), then swaps in the server's copy. */
export async function sendMessage(conversationId: string, content: string, attachments: Attachment[], isInternalNote: boolean, retryOf?: Message) {
  const { agent } = getState();
  if (!agent) return;
  const localId = retryOf?.id || `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const optimistic: Message = {
    id: localId, conversationId, content, attachments, isInternalNote, seen: false, pending: true,
    sender: { type: 'agent', id: agent.id, name: agent.name, avatar: agent.avatar }, createdAt: new Date().toISOString(),
  };
  if (retryOf) replaceMessage(conversationId, localId, optimistic);
  else addMessage(optimistic);
  try {
    const created = await api<Message>('/messages', {
      body: { conversationId, sender: { type: 'agent', id: agent.id, name: agent.name, avatar: agent.avatar }, content, attachments, isInternalNote },
    });
    replaceMessage(conversationId, localId, created);
  } catch (e) {
    replaceMessage(conversationId, localId, { ...optimistic, pending: false, failed: true });
    throw e;
  }
}

/**
 * Upload a photo from the camera or library; returns the attachment to send with the reply.
 * Uses XMLHttpRequest: Expo's fetch can't send React Native's { uri } file parts.
 */
export function uploadImage(uri: string, name?: string, mimeType?: string): Promise<Attachment> {
  const { server, token } = getState();
  const form = new FormData();
  const fileName = name || uri.split('/').pop() || `photo-${Date.now()}.jpg`;
  form.append('file', { uri, name: fileName, type: mimeType || 'image/jpeg' } as any);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${server}/api/messages/upload`);
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.timeout = 60000;
    xhr.onload = () => {
      let data: any = null;
      try { data = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status >= 200 && xhr.status < 300 && data?.url) resolve(data as Attachment);
      else reject(new Error(data?.error || `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error(`Can't reach ${server}.`));
    xhr.ontimeout = () => reject(new Error('The upload took too long.'));
    xhr.send(form);
  });
}
