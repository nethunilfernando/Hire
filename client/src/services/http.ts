import type { Me } from '../types';

const BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export interface Session {
  accessToken: string;
  user: Me;
}

// The access token lives only in memory; the refresh token is an httpOnly cookie.
let accessToken: string | null = null;
let onSessionChange: (session: Session | null) => void = () => {};
let refreshing: Promise<Session | null> | null = null;

export function setSession(session: Session | null) {
  accessToken = session?.accessToken ?? null;
  onSessionChange(session);
}

export function subscribeSession(listener: (session: Session | null) => void) {
  onSessionChange = listener;
}

/** Use the refresh cookie to get a new access token. Concurrent callers share one request. */
export function refreshSession(): Promise<Session | null> {
  refreshing ??= fetch(`${BASE}/auth/refresh`, { method: 'POST', credentials: 'include' })
    .then(async (res) => (res.status === 200 ? ((await res.json()) as Session) : null))
    .catch(() => null)
    .then((session) => {
      setSession(session);
      return session;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

interface Options {
  method?: string;
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
}

export async function http<T>(path: string, { method = 'GET', body, query }: Options = {}, retry = true): Promise<T> {
  let url = `${BASE}${path}`;
  if (query) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const isForm = body instanceof FormData;
  const headers: Record<string, string> = {};
  if (!isForm && body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(url, {
    method,
    headers,
    credentials: 'include',
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });

  if (res.status === 401 && retry && accessToken) {
    if (await refreshSession()) return http<T>(path, { method, body, query }, false);
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error ?? `Request failed (${res.status})`, res.status);
  return data as T;
}
