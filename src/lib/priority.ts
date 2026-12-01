import type { Priority } from './types';

/** Same levels as the desktop dashboard ('critical' is shown as Urgent). */
export const PRIORITIES: { key: Priority; label: string; color: string }[] = [
  { key: 'critical', label: 'Urgent', color: '#DC2626' },
  { key: 'high', label: 'High', color: '#EA580C' },
  { key: 'medium', label: 'Medium', color: '#CA8A04' },
  { key: 'low', label: 'Low', color: '#2563EB' },
  { key: 'none', label: 'No priority', color: '#9CA3AF' },
];
export const priorityMeta = (p?: Priority) => (p && p !== 'none' ? PRIORITIES.find(x => x.key === p) : undefined);
