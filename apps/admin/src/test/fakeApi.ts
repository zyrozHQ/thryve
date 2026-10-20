import type { AdminExercise, MissingMediaCounts } from '@shared-types';
import { vi } from 'vitest';

export const ADMIN_KEY = 'admin-key-0123456789abcdef0123456789';

export function exercise(overrides: Partial<AdminExercise> = {}): AdminExercise {
  return {
    id: overrides.id ?? Math.random().toString(16).slice(2),
    name: 'Alpha Curl',
    imageUrl: 'https://example.com/a.png',
    videoUrl: 'https://example.com/a.mp4',
    equipments: ['Dumbbell'],
    bodyParts: ['Biceps'],
    exerciseType: 'weight_reps',
    sortPriority: 0,
    source: 'dataset',
    editedFields: [],
    hidden: false,
    ...overrides,
  };
}

export interface FakePlannerEntry {
  id: string;
  exerciseId: string;
  name: string;
  imageUrl?: string;
  sets: number;
  reps: number;
  weight: number | null;
}

export interface FakeSuggestion {
  id: string;
  exerciseId: string;
  exerciseName: string;
  field: 'image' | 'video';
  url: string;
  currentUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  checkedAt: string;
}

interface FakeApiOptions {
  /** Story 13-07 — imported media suggestions. */
  suggestions?: FakeSuggestion[];
  /** Story 13-05 — the weekly plan, by day (`mon`…`sun`). */
  planner?: Record<string, FakePlannerEntry[]>;
  validKey?: string;
  exercises?: AdminExercise[];
  stats?: MissingMediaCounts;
  /** Story 13-08 — how many exercises match across every page (default: the
   * ones given, all on one page). */
  totalItems?: number;
  /** Respond 401 to every exercises call, as if the key was rotated. */
  revoked?: boolean;
  /** Answer `/admin/ping` with 404, as a backend deployed before Epic 13. */
  noAdminApi?: boolean;
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': status < 400 ? 'application/json' : 'application/problem+json' },
  });
}

/** Stubs `fetch` with a tiny fake of the admin API and records each call's
 * URL. */
export function fakeApi(options: FakeApiOptions = {}) {
  const validKey = options.validKey ?? ADMIN_KEY;
  const exercises = options.exercises ?? [exercise()];
  const stats = options.stats ?? { total: exercises.length, missingImage: 0, missingVideo: 0, missingBoth: 0 };
  const calls: URL[] = [];
  /** Which instance proxy (`/instance/<name>/api/...`) each call went to. */
  const instances: string[] = [];
  const patches: { id: string; body: Record<string, unknown> }[] = [];
  const posts: { path: string; body?: Record<string, unknown> }[] = [];
  const deletes: string[] = [];
  const planner: Record<string, FakePlannerEntry[]> = options.planner ?? {};
  const suggestions: FakeSuggestion[] = options.suggestions ?? [];

  /** Mirrors the server: a URL with "bad" fails the re-check; a filled field
   * needs `replace`. */
  function approveSuggestion(id: string, replace: boolean): Response {
    const s = suggestions.find((x) => x.id === id && x.status === 'pending');
    if (!s) return json(404, { title: 'Not Found', status: 404, detail: 'Not found' });
    if (s.url.includes('bad')) {
      return json(422, {
        title: 'Unprocessable Entity',
        status: 422,
        detail: 'The suggested URL failed the media check.',
        errors: [{ field: s.field === 'image' ? 'imageUrl' : 'videoUrl', message: 'Not an image (got text/html)' }],
      });
    }
    if (s.currentUrl && !replace) {
      return json(409, { type: '/problems/media-field-filled', title: 'Conflict', status: 409, detail: `${s.exerciseName} already has an image: ${s.currentUrl}` });
    }
    s.status = 'approved';
    return json(200, { data: s });
  }

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const prefix = url.pathname.match(/^\/instance\/([^/]+)(\/api\/.*)$/);
    if (!prefix) throw new Error(`Request outside an instance proxy: ${url.pathname}`);
    instances.push(prefix[1]);
    url.pathname = prefix[2];
    calls.push(url);
    const key = new Headers(init?.headers).get('X-Admin-Key');
    const unauthorized = json(401, { title: 'Unauthorized', status: 401, detail: 'Missing or invalid admin key' });
    if (key !== validKey) return unauthorized;

    if (url.pathname === '/api/admin/ping' && options.noAdminApi) {
      return json(404, { title: 'Not Found', status: 404, detail: 'Cannot GET /api/admin/ping' });
    }
    if (url.pathname === '/api/admin/ping') return json(200, { data: { status: 'ok' } });
    if (options.revoked) return unauthorized;
    if (url.pathname === '/api/admin/exercises/stats') return json(200, { data: stats });
    const plannerMatch = url.pathname.match(/^\/api\/planner\/(mon|tue|wed|thu|fri|sat|sun)(?:\/exercises(?:\/([^/]+))?)?$/);
    if (plannerMatch) {
      const [, day, entryId] = plannerMatch;
      const entries = (planner[day] ??= []);
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined;
      if (init?.method === 'POST') {
        posts.push({ path: url.pathname, body });
        const found = exercises.find((e) => e.id === body?.exerciseId);
        if (!found) return json(404, { title: 'Not Found', status: 404, detail: 'Exercise not found' });
        if (entries.some((e) => e.exerciseId === found.id)) {
          return json(409, { title: 'Conflict', status: 409, detail: `Exercise ${found.id} is already in ${day}'s plan` });
        }
        const entry = { id: `entry-${found.id}`, exerciseId: found.id, name: found.name, imageUrl: found.imageUrl, sets: 3, reps: 10, weight: null };
        entries.push(entry);
        return json(201, { data: entry });
      }
      const entry = entries.find((e) => e.id === entryId);
      if (init?.method === 'PATCH' && entry) {
        patches.push({ id: entry.id, body: body ?? {} });
        Object.assign(entry, body);
        return json(200, { data: entry });
      }
      if (init?.method === 'DELETE' && entry) {
        deletes.push(url.pathname);
        entries.splice(entries.indexOf(entry), 1);
        return new Response(null, { status: 204 });
      }
      return json(200, { data: { day, exercises: entries } });
    }
    if (url.pathname === '/api/admin/media-suggestions') {
      const pending = suggestions.filter((s) => s.status === 'pending');
      return json(200, { data: pending, meta: { pagination: { totalItems: pending.length, itemsPerPage: 20, totalPages: 1, currentPage: 1 } } });
    }
    const suggestionAction = url.pathname.match(/^\/api\/admin\/media-suggestions\/([^/]+)(?:\/(approve|reject))?$/);
    if (suggestionAction && init?.method === 'POST') {
      const body = init.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined;
      posts.push({ path: url.pathname, body });
      const [, id, action] = suggestionAction;
      if (id === 'approve-batch') {
        const ids = (body?.ids as string[]) ?? [];
        const results = ids.map((sid) => {
          const res = approveSuggestion(sid, false);
          return res.ok ? { id: sid, status: 'approved' } : { id: sid, status: 'failed', message: `Could not approve ${sid}` };
        });
        return json(200, { data: results });
      }
      if (action === 'approve') return approveSuggestion(id, body?.replace === true);
      const s = suggestions.find((x) => x.id === id && x.status === 'pending');
      if (!s) return json(404, { title: 'Not Found', status: 404, detail: 'Not found' });
      s.status = 'rejected';
      return json(200, { data: s });
    }
    if (init?.method === 'POST') {
      const body = init.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined;
      posts.push({ path: url.pathname, body });
      if (url.pathname === '/api/admin/exercises') {
        const created = exercise({ ...(body as Partial<AdminExercise>), id: `new-${exercises.length + 1}`, source: 'custom' });
        exercises.push(created);
        return json(201, { data: created });
      }
      // Story 13-08 — bulk hide/unhide.
      const allMatching = url.pathname.match(/^\/api\/admin\/exercises\/(hide|unhide)-matching$/);
      if (allMatching) return json(200, { data: { updated: options.totalItems ?? exercises.length } });
      const bulk = url.pathname.match(/^\/api\/admin\/exercises\/(hide|unhide)-batch$/);
      if (bulk) {
        const targets = exercises.filter((e) => ((body?.ids as string[]) ?? []).includes(e.id));
        for (const e of targets) e.hidden = bulk[1] === 'hide';
        return json(200, { data: { updated: targets.length } });
      }
      const toggle = url.pathname.match(/^\/api\/admin\/exercises\/([^/]+)\/(hide|unhide)$/);
      const target = toggle && exercises.find((e) => e.id === toggle[1]);
      if (toggle && target) {
        target.hidden = toggle[2] === 'hide';
        return json(200, { data: target });
      }
      return json(404, { title: 'Not Found', status: 404, detail: 'Not found' });
    }
    const byId = url.pathname.match(/^\/api\/admin\/exercises\/([^/]+)$/);
    if (byId) {
      const found = exercises.find((e) => e.id === byId[1]);
      if (!found) return json(404, { title: 'Not Found', status: 404, detail: 'Exercise not found' });
      if (init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body)) as Record<string, unknown>;
        patches.push({ id: found.id, body });
        // Mirrors the server's media check: any URL containing "bad" fails.
        const errors = (['imageUrl', 'videoUrl'] as const)
          .filter((f) => typeof body[f] === 'string' && (body[f] as string).includes('bad'))
          .map((field) => ({ field, message: field === 'imageUrl' ? 'Not an image (got text/html)' : 'Not an MP4 video (got text/html)' }));
        if (errors.length) return json(422, { title: 'Unprocessable Entity', status: 422, detail: 'Media check failed', errors });
        Object.assign(found, body, { editedFields: [...new Set([...found.editedFields, ...Object.keys(body)])] });
        for (const f of ['imageUrl', 'videoUrl'] as const) if (found[f] === '') delete found[f];
      }
      return json(200, { data: found });
    }
    if (url.pathname === '/api/admin/exercises') {
      return json(200, {
        data: exercises,
        meta: {
          pagination: {
            totalItems: options.totalItems ?? exercises.length,
            itemsPerPage: 25,
            totalPages: Math.max(1, Math.ceil((options.totalItems ?? exercises.length) / 25)),
            currentPage: Number(url.searchParams.get('page') ?? 1),
          },
        },
      });
    }
    return json(404, { title: 'Not Found', status: 404, detail: 'Not found' });
  });

  vi.stubGlobal('fetch', fetchMock);
  return {
    calls,
    instances,
    patches,
    posts,
    deletes,
    planner,
    /** Query params of the most recent call to `path`. */
    lastQuery(path: string): URLSearchParams {
      const call = [...calls].reverse().find((u) => u.pathname === path);
      if (!call) throw new Error(`No call to ${path}`);
      return call.searchParams;
    },
  };
}
