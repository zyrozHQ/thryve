import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';

export interface Call {
  method: string;
  path: string;
  body: unknown;
  headers: Record<string, string>;
}

type Handler = (call: Call) => { status?: number; data?: unknown } | undefined;

/** Stubs `fetch` for `/api/*`: each handler is keyed "METHOD /path" (query
 * string ignored) and returns `{ data }` (wrapped in the API envelope) or a status. */
export function mockApi(handlers: Record<string, Handler | { status?: number; data?: unknown }>) {
  const calls: Call[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const method = init?.method ?? 'GET';
    const path = url.pathname.replace(/^\/api/, '');
    const call: Call = { method, path, body: init?.body ? JSON.parse(String(init.body)) : undefined, headers: (init?.headers ?? {}) as Record<string, string> };
    calls.push(call);
    const handler = handlers[`${method} ${path}`];
    const result = typeof handler === 'function' ? handler(call) : handler;
    if (!result) return new Response(JSON.stringify({ title: 'Not Found', status: 404, detail: `${method} ${path}` }), { status: 404 });
    const status = result.status ?? 200;
    if (status === 204) return new Response(null, { status });
    const body = status >= 400 ? { title: 'Error', status, detail: 'error' } : { data: result.data };
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fetchMock);
  return calls;
}

export function renderWithProviders(
  ui: ReactElement,
  { path = '/', route = '/', state }: { path?: string; route?: string; state?: unknown } = {},
) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[{ pathname: route, state }]}>
        <Routes>
          <Route path={path} element={ui} />
          <Route path="*" element={<div>elsewhere</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
