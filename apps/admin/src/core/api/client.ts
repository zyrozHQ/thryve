import type { ApiProblemDetails, ApiSuccess } from '@shared-types';
import { apiBase, type Instance } from '@/core/instance/instances';

/** A non-2xx response, decoded from its RFC 9457 Problem Details body. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly problem?: ApiProblemDetails,
  ) {
    super(problem?.detail ?? `Request failed (${status})`);
  }
}

type QueryValue = string | number | boolean | undefined;

export interface RequestOptions {
  /** The admin key to send; defaults to the signed-in one. */
  adminKey?: string | null;
  query?: Record<string, QueryValue>;
}

let currentInstance: Instance = 'local';
let currentKey: string | null = null;
let onUnauthorized: () => void = () => undefined;

/** Called by the auth provider so every request goes to the chosen instance
 * with its signed-in key, and any 401 signs out. */
export function configureClient(options: {
  instance: Instance;
  adminKey: string | null;
  onUnauthorized: () => void;
}): void {
  currentInstance = options.instance;
  currentKey = options.adminKey;
  onUnauthorized = options.onUnauthorized;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== '') params.set(name, String(value));
  }
  const qs = params.toString();
  return `${apiBase(currentInstance)}${path}${qs ? `?${qs}` : ''}`;
}

/** The only place raw `fetch` lives. Returns the whole `{ data, meta }`
 * envelope. */
async function apiRequest<T>(
  method: 'GET' | 'PATCH' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  options: RequestOptions & { body?: unknown } = {},
): Promise<ApiSuccess<T>> {
  const key = options.adminKey !== undefined ? options.adminKey : currentKey;
  const headers: Record<string, string> = key ? { 'X-Admin-Key': key } : {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(buildUrl(path, options.query), {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const problem = (await response.json().catch(() => undefined)) as ApiProblemDetails | undefined;
    // A sign-in attempt passes its own key and handles 401 itself.
    if (response.status === 401 && options.adminKey === undefined) onUnauthorized();
    throw new ApiError(response.status, problem);
  }
  // 204 No Content (a DELETE) has no envelope.
  if (response.status === 204) return { data: undefined as T };
  return (await response.json()) as ApiSuccess<T>;
}

export function apiGet<T>(path: string, options: RequestOptions = {}): Promise<ApiSuccess<T>> {
  return apiRequest<T>('GET', path, options);
}

export function apiPatch<T>(path: string, body: unknown): Promise<ApiSuccess<T>> {
  return apiRequest<T>('PATCH', path, { body });
}

/** Story 18-03 — the diet plan and rules are replaced whole. */
export function apiPut<T>(path: string, body: unknown): Promise<ApiSuccess<T>> {
  return apiRequest<T>('PUT', path, { body });
}

export function apiPost<T>(path: string, body?: unknown): Promise<ApiSuccess<T>> {
  return apiRequest<T>('POST', path, { body });
}

export async function apiDelete(path: string): Promise<void> {
  await apiRequest<void>('DELETE', path);
}
