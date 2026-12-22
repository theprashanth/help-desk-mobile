import type { Conversation, Customer, SnoozePreset } from './types';

/** "now", "5m", "4h", "3d", "2w", then a date. */
export function timeAgo(iso?: string, now = Date.now()): string {
  if (!iso) return '';
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'now';
  const m = Math.floor(s / 60); if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24); if (d < 7) return `${d}d`;
  const w = Math.floor(d / 7); if (w < 5) return `${w}w`;
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export const timeAgoLong = (iso?: string) => {
  const t = timeAgo(iso);
  return !t ? '' : t === 'now' ? 'just now' : /\d[mhdw]$/.test(t) ? `${t} ago` : t;
};

/** Real name, else email, else the visitor id (like Intercom). */
export function customerName(c?: Pick<Customer, 'id' | 'name' | 'email'> | null): string {
  if (!c) return 'Unknown';
  const n = (c.name || '').trim();
  if (n && !/^(guest|visitor|anonymous)$/i.test(n) && !/^guest[_ ]/i.test(n)) return n;
  if (c.email) return c.email;
  // Like Intercom: anonymous visitors show their id
  return (c as any).externalId || c.id || 'Unknown';
}

export function initials(name: string): string {
  const clean = name.replace(/[#@].*$/, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return ((parts[0][0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** When the conversation last had a message (servers that don't send it: when it last changed). */
export const activityAt = (c: Pick<Conversation, 'lastMessageAt' | 'updatedAt'>) => c.lastMessageAt || c.updatedAt;

// ── Inbox views & states (same rules as the desktop dashboard) ──
export type InboxState = 'open' | 'snoozed' | 'closed';

export const isSnoozed = (c: Pick<Conversation, 'snoozedUntil'>, now = Date.now()) => !!c.snoozedUntil && new Date(c.snoozedUntil).getTime() > now;

export function matchesState(c: Conversation, st: InboxState, now = Date.now()): boolean {
  // A reopened Resolved/Closed conversation is back in Open (as on the dashboard)
  const live = c.status === 'open' || c.status === 'waiting' || (!!c.reopenedAt && (c.status === 'resolved' || c.status === 'closed'));
  if (st === 'closed') return !live;
  if (!live) return false;
  return st === 'snoozed' ? isSnoozed(c, now) : !isSnoozed(c, now);
}

/** View ids: yours | mentions | created | all | unassigned | team:<id> */
export function matchesView(c: Conversation, view: string, myId?: string, mentionIds: string[] = []): boolean {
  if (c.aiAgent?.state === 'active') return false; // the AI Agent is still answering
  if (c.mergedInto) return false;
  if (view === 'yours') return !!myId && c.assignedAgentId === myId;
  if (view === 'created') return !!myId && c.createdByAgentId === myId;
  if (view === 'unassigned') return !c.assignedAgentId;
  if (view === 'mentions') return mentionIds.includes(c.id);
  if (view.startsWith('team:')) return c.teamId === view.slice(5);
  return true;
}

// ── Snooze ──
export type SnoozeOption = { value: string; label: string; sub: string };

export const DEFAULT_SNOOZE_PRESETS: SnoozePreset[] = [
  { kind: 'hours', amount: 3, label: 'Later today' }, { kind: 'tomorrow' }, { kind: 'next-week' }, { kind: 'next-month' },
];

export function snoozeOptions(presets: SnoozePreset[]): SnoozeOption[] {
  return (presets.length ? presets : DEFAULT_SNOOZE_PRESETS).map(p => {
    switch (p.kind) {
      case 'hours': { const n = p.amount || 1; return { value: `h:${n}`, label: p.label || `In ${n} hour${n === 1 ? '' : 's'}`, sub: fmtWhen(computeSnoozeUntil(`h:${n}`)) }; }
      case 'days': { const n = p.amount || 1; return { value: `d:${n}`, label: p.label || `In ${n} day${n === 1 ? '' : 's'}`, sub: fmtWhen(computeSnoozeUntil(`d:${n}`)) }; }
      case 'tomorrow': return { value: 'tomorrow', label: p.label || 'Tomorrow', sub: fmtWhen(computeSnoozeUntil('tomorrow')) };
      case 'next-week': return { value: 'next-week', label: p.label || 'Next week', sub: fmtWhen(computeSnoozeUntil('next-week')) };
      default: return { value: 'next-month', label: p.label || 'Next month', sub: fmtWhen(computeSnoozeUntil('next-month')) };
    }
  });
}

export function computeSnoozeUntil(value: string, from = new Date()): string {
  const d = new Date(from);
  const m = /^(h|d):(\d+)$/.exec(value);
  if (m) {
    const n = parseInt(m[2], 10);
    if (m[1] === 'h') d.setHours(d.getHours() + n);
    else { d.setDate(d.getDate() + n); d.setHours(9, 0, 0, 0); }
    return d.toISOString();
  }
  if (value === 'tomorrow') { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); }
  else if (value === 'next-week') { d.setDate(d.getDate() + (((8 - d.getDay()) % 7) || 7)); d.setHours(9, 0, 0, 0); }
  else if (value === 'next-month') { d.setMonth(d.getMonth() + 1, 1); d.setHours(9, 0, 0, 0); }
  else d.setHours(d.getHours() + 3);
  return d.toISOString();
}

/** "Today 4:30 PM", "Tomorrow 9:00 AM", "Mon 9:00 AM", "Dec 1, 9:00 AM" */
export function fmtWhen(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(now)) / 86400000);
  if (diff === 0) return `Today ${time}`;
  if (diff === 1) return `Tomorrow ${time}`;
  if (diff > 1 && diff < 7) return `${d.toLocaleDateString([], { weekday: 'short' })} ${time}`;
  return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`;
}

// ── Where a customer message came from ──
export function deviceLabel(metadata: any, session?: Customer['session']): string {
  const fresh = !!metadata?.channel;
  const os = (fresh ? metadata?.os : session?.os || metadata?.os)?.replace('OS X', 'macOS').replace(/^macOS (Catalina|Mojave|Big Sur|Monterey)$/, 'macOS').replace(/^Windows 10$/, 'Windows');
  const browser: string | undefined = fresh ? metadata?.browser : session?.browser || metadata?.browser;
  const declared = String(metadata?.platform || '').toLowerCase();
  const platform = fresh && (declared === 'ios' || declared === 'android') ? declared
    : /ios|ipad|iphone/i.test(os || '') ? 'ios' : /android/i.test(os || '') ? 'android' : 'web';
  const platformName = platform === 'ios' ? 'iOS' : platform === 'android' ? 'Android' : '';
  const browserName = browser && !/unknown/i.test(browser) ? browser.replace(/\s+\d+(\.\d+)*$/, '') : '';
  if (fresh && metadata?.channel === 'app' && platformName) return `${platformName} App`;
  if (browserName && os) return `${browserName} on ${os}`;
  return browserName || os || 'Web';
}

/** Local time in the customer's zone, e.g. "4:05 PM". */
export function localTime(tz?: string): string | null {
  if (!tz) return null;
  try { return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', timeZone: tz }); } catch { return null; }
}

export function fmtDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? String(iso) : d.toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

/** Strip simple HTML/markdown from previews. */
export const plain = (s?: string) => (s || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
