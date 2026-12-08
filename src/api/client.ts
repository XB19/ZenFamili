/** Accès au backend ZenFamili (`backend/`, Spring Boot). Adresse : variable `VITE_API_URL`
 * (par défaut http://localhost:8390, le port du backend). Jeton gardé dans le stockage local. */

const TOKEN_KEY = 'zenfamili.token';

export const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8390').replace(/\/+$/, '');

/** Erreur renvoyée par l'API : `{ code, message }` en français. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

let token: string | null = localStorage.getItem(TOKEN_KEY);
let onUnauthorized: (() => void) | null = null;

export const hasToken = () => token != null;

export function setToken(value: string | null) {
  token = value;
  if (value) localStorage.setItem(TOKEN_KEY, value);
  else localStorage.removeItem(TOKEN_KEY);
}

/** Appelé quand le jeton est refusé (session expirée) : retour à l'accueil des visiteurs. */
export function onSessionExpired(handler: () => void) {
  onUnauthorized = handler;
}

export async function api<T = unknown>(path: string, options: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token && options.auth !== false) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, 'RESEAU', 'Serveur injoignable. Vérifiez votre connexion et réessayez.');
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const e = (data ?? {}) as { code?: string; message?: string };
    if (res.status === 401 && token && !path.startsWith('/auth/')) {
      setToken(null);
      onUnauthorized?.();
    }
    throw new ApiError(res.status, e.code ?? String(res.status), e.message ?? 'Erreur du serveur, réessayez dans un instant.');
  }
  return data as T;
}

/** Message à afficher pour une erreur quelconque. */
export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Une erreur est survenue.');

export const errorCode = (e: unknown) => (e instanceof ApiError ? e.code : '');
