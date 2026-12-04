import Constants from 'expo-constants';
import { getState } from './store';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

/** Clean up what people type: trims, adds http(s)://, drops a trailing slash or /api. */
export function normalizeServer(input: string): string {
  let s = input.trim().replace(/\/+$/, '').replace(/\/api$/, '');
  if (!/^https?:\/\//i.test(s)) s = (/^(localhost|127\.|10\.|192\.168\.|172\.)/.test(s) ? 'http://' : 'https://') + s;
  return s;
}

/** The server this build always uses (app.json › expo.extra.serverUrl). Empty = the sign-in screen asks for it. */
export const FIXED_SERVER: string | null = (() => {
  const v = String((Constants.expoConfig?.extra as any)?.serverUrl || '').trim();
  return v ? normalizeServer(v) : null;
})();

/** The workspace's Messenger App ID (app.json › expo.extra.appId): lets Sign in show your logo before anyone has signed in. */
export const APP_ID: string = String((Constants.expoConfig?.extra as any)?.appId || '').trim();

/** Server paths like /uploads/x.png → full address. */
export function absUrl(u?: string | null): string | undefined {
  if (!u) return undefined;
  if (/^(https?:|data:|file:)/i.test(u)) return u;
  return getState().server + (u.startsWith('/') ? u : `/${u}`);
}

export async function api<T = any>(path: string, opts: { method?: string; body?: any; form?: FormData; server?: string; token?: string | null } = {}): Promise<T> {
  const { server, token } = getState();
  const base = opts.server ?? server;
  const tok = opts.token === undefined ? token : opts.token;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (tok) headers.Authorization = `Bearer ${tok}`;
  let body: any;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(opts.body); }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  let res: Response;
  try {
    res = await fetch(`${base}/api${path}`, { method: opts.method || (body ? 'POST' : 'GET'), headers, body, signal: controller.signal });
  } catch (e: any) {
    throw new ApiError(e?.name === 'AbortError' ? "The server didn't answer in time." : `Can't reach ${base}. Check the address and your connection.`, 0);
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    if (res.status === 401 && tok && onUnauthorized) onUnauthorized();
    throw new ApiError((data && data.error) || `Request failed (${res.status})`, res.status);
  }
  return data as T;
}
