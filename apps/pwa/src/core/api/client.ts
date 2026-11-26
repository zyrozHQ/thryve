import type { ApiPaginationMeta, ApiProblemDetails, ApiSuccess } from '@shared-types';
import { apiKeyStore } from '@/core/storage';

/** A non-2xx response, decoded from its RFC 9457 Problem Details body. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly problem?: ApiProblemDetails,
  ) {
    super(problem?.detail ?? `Request failed (${status})`);
  }
}

type QueryValue = string | number | boolean | undefined | null;
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

let onUnauthorized: () => void = () => undefined;

/** The app shell registers this so a 401 (key changed on the server) sends
 * the user back to the connect screen. */
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

export const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api';

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.set(name, String(value));
  }
  const qs = params.toString();
  return `${API_BASE}${path}${qs ? `?${qs}` : ''}`;
}

export interface RequestOptions {
  query?: Record<string, QueryValue>;
  body?: unknown;
  /** Use this key instead of the stored one (the connect screen's check). */
  apiKey?: string;
}

/** The only place raw `fetch` lives. Returns the whole `{ data, meta }` envelope. */
export async function apiRequest<T>(method: Method, path: string, options: RequestOptions = {}): Promise<ApiSuccess<T>> {
  const key = options.apiKey ?? apiKeyStore.get();
  const headers: Record<string, string> = {};
  if (key) headers['X-API-Key'] = key;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(buildUrl(path, options.query), {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const problem = (await response.json().catch(() => undefined)) as ApiProblemDetails | undefined;
    if (response.status === 401 && options.apiKey === undefined) onUnauthorized();
    throw new ApiError(response.status, problem);
  }
  if (response.status === 204) return { data: undefined as T };
  return (await response.json()) as ApiSuccess<T>;
}

export async function api<T>(method: Method, path: string, options: RequestOptions = {}): Promise<T> {
  return (await apiRequest<T>(method, path, options)).data;
}

export interface Page<T> {
  items: T[];
  pagination: ApiPaginationMeta;
}

export async function apiPage<T>(path: string, query: Record<string, QueryValue>): Promise<Page<T>> {
  const res = await apiRequest<T[]>('GET', path, { query });
  return {
    items: res.data,
    pagination: res.meta?.pagination ?? { totalItems: res.data.length, itemsPerPage: res.data.length, totalPages: 1, currentPage: 1 },
  };
}

/** PUT a file straight to a presigned storage URL (selfie, avatar). The
 * storage bucket must allow this site's origin in its CORS rules. */
export async function uploadToPresignedUrl(url: string, blob: Blob, contentType: string): Promise<void> {
  const response = await fetch(url, { method: 'PUT', headers: { 'Content-Type': contentType }, body: blob });
  if (!response.ok) throw new ApiError(response.status);
}
