import { api } from './api';
import { getState, patchConversation, upsertConversation } from './store';
import type { Conversation, Priority } from './types';

/** Change a conversation; the list updates at once and is put back if the server says no. */
async function update(id: string, patch: Partial<Conversation>, call: () => Promise<Conversation | null>) {
  const before = getState().conversations[id];
  patchConversation(id, { ...patch, updatedAt: before?.updatedAt });
  try {
    const updated = await call();
    if (updated && updated.id) upsertConversation(updated);
  } catch (e) {
    if (before) upsertConversation(before);
    throw e;
  }
}

const put = (id: string, body: any) => api<Conversation>(`/tickets/${id}`, { method: 'PUT', body });

export const closeConversation = (id: string) => update(id, { status: 'closed' }, () => put(id, { status: 'closed' }));
export const reopenConversation = (id: string) => update(id, { status: 'open', snoozedUntil: null }, () => put(id, { status: 'open', snoozedUntil: null }));
export const snoozeConversation = (id: string, until: string) => update(id, { snoozedUntil: until }, () => put(id, { snoozedUntil: until }));
export const unsnoozeConversation = (id: string) => update(id, { snoozedUntil: null }, () => put(id, { snoozedUntil: null }));
export const assignConversation = (id: string, agentId: string | null) =>
  update(id, { assignedAgentId: agentId || undefined }, () => api<Conversation>(`/tickets/${id}/assign`, { method: 'PUT', body: { agentId } }));
export const setPriority = (id: string, priority: Priority) => update(id, { priority }, () => put(id, { priority }));
export const setStarred = (id: string, starred: boolean) => update(id, { starred }, () => put(id, { starred }));
export const assignTeam = (id: string, teamId: string | null) => update(id, { teamId: teamId || undefined }, () => put(id, { teamId }));
