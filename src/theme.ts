/** One place for the app's colours. Change HEADER_BLUE to re-brand every header. */
export const HEADER_BLUE = '#1F5BFF';

export const colors = {
  header: HEADER_BLUE,
  headerText: '#FFFFFF',
  primary: HEADER_BLUE,
  bg: '#FFFFFF',
  screen: '#F4F5F7',
  text: '#111418',
  sub: '#6B7280',
  faint: '#9CA3AF',
  line: '#E5E7EB',
  customerBubble: '#EAEDF2',
  teamBubble: '#E6EDFE',
  noteBubble: '#FFF4C7',
  noteBorder: '#F5D76E',
  snooze: '#F59E0B',
  close: '#EF4444',
  reopen: '#10B981',
  danger: '#DC2626',
};

const AVATAR_COLORS = ['#F97316', '#8B5CF6', '#10B981', '#EC4899', '#0EA5E9', '#EAB308', '#6366F1', '#14B8A6', '#F43F5E', '#84CC16'];

/** Same person → same colour every time. */
export function avatarColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}
