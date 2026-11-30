import { api } from './api';
import { getState, setState } from './store';
import type { ContactDetail, Customer } from './types';

const cache: Record<string, ContactDetail> = {};

export async function loadContact(id: string): Promise<ContactDetail> {
  const d = await api<ContactDetail>(`/contacts/${encodeURIComponent(id)}`);
  cache[id] = d;
  return d;
}
export const cachedContact = (id: string) => cache[id];

/** Save tags (or other basic fields) on a person. */
export async function updateCustomer(id: string, patch: Partial<Pick<Customer, 'tags' | 'name' | 'email' | 'phone'>>) {
  const updated = await api<Customer>(`/customers/${encodeURIComponent(id)}`, { method: 'PUT', body: patch });
  if (cache[id]) cache[id] = { ...cache[id], customer: { ...cache[id].customer, ...updated } };
  // Keep the copies inside inbox conversations in step
  setState(s => {
    const next = { ...s.conversations };
    for (const c of Object.values(next)) if (c.customer.id === id) next[c.id] = { ...c, customer: { ...c.customer, ...updated } };
    return { conversations: next };
  });
  return updated;
}

/** Known device-ish custom attributes, so the profile can show an app section. */
export const DEVICE_KEYS: Record<string, string> = {
  app_version: 'App version', appVersion: 'App version',
  device_model: 'Device', deviceModel: 'Device', device: 'Device',
  os_version: 'OS version', osVersion: 'OS version',
  app_platform: 'Platform', platform: 'Platform',
  app_sessions: 'Sessions', sessions: 'Sessions',
  app_last_seen: 'Last seen', last_seen_app: 'Last seen',
};

export function knownTags(): string[] {
  return getState().tagNames;
}
