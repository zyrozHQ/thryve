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
  /** Story 19-04 — timed cardio entries. */
  kind?: 'sets' | 'timed';
  cardio?: Record<string, unknown> | null;
  summary?: string;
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

/** Story 18-03 — the diet API's state in the fake. */
export interface FakeDietOption {
  label: string;
  description: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}
export interface FakeDietMeal {
  id?: string;
  time: string;
  name: string;
  options: FakeDietOption[];
  prepNote?: string | null;
}
export interface FakeFood {
  id: string;
  name: string;
  aliases: string[];
  source: string;
  sourceCode: string | null;
  per100g: { kcal: number; protein: number; carbs: number; fat: number; fibre: number };
  servings: { unit: string; grams: number }[];
  defaultServing: string | null;
  needsReview: boolean;
  reviewReasons: string[];
  editedFields: string[];
}
export interface FakeDiet {
  defaultPlan?: FakeDietMeal[] | null;
  weekdays?: Record<string, FakeDietMeal[]>;
  dates?: Record<string, FakeDietMeal[]>;
  rules?: string[];
  foods?: FakeFood[];
  unknownFoods?: { name: string; count: number; lastDate: string }[];
}

/** Story 19-02 — a habit as the API returns it. */
export interface FakeHabit {
  id: string;
  name: string;
  icon: string;
  repeat: 'daily' | 'specificDays' | 'once';
  selectedDays?: string[];
  date?: string;
  timeOfDay: string;
  remindersEnabled: boolean;
  remindBeforeMinutes: number;
  note: string | null;
  group: string;
  streak: number;
  healthLink?: { metric: 'steps'; target: number };
}

/** Story 19-03 — the weight goal. */
export interface FakeGoal {
  startDate: string;
  startWeightKg: number;
  targetDate: string;
  targetWeightKg: number;
  weighInDay: string;
  checkpoints: { date: string; targetKg: number }[];
  progress: {
    latestWeighIn: { date: string; weightKg: number } | null;
    checkpoint: { date: string; targetKg: number } | null;
    onTrack: boolean | null;
    behindKg: number | null;
    daysLeft: number;
  };
}

interface FakeApiOptions {
  /** Story 19-03 — the goal and logged weights. */
  goal?: FakeGoal | null;
  weightLogs?: { date: string; weightKg: number; waistCm?: number }[];
  /** Story 19-02 — habits and each habit's last-7-days statuses. */
  habits?: FakeHabit[];
  habitHistory?: Record<string, { date: string; status: string }[]>;
  /** Story 18-03 — diet plan, rules and food table. */
  diet?: FakeDiet;
  /** Story 13-07 — imported media suggestions. */
  suggestions?: FakeSuggestion[];
  /** Story 13-05 — the weekly plan, by day (`mon`…`sun`). */
  planner?: Record<string, FakePlannerEntry[]>;
  /** Story 17-05 — one-time plans, by date ("YYYY-MM-DD"). */
  datedPlans?: Record<string, FakePlannerEntry[]>;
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

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** Local "YYYY-MM-DD", like the server's calendar days. */
export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function weekdayOf(date: string): string {
  return WEEKDAYS[new Date(`${date}T12:00:00`).getDay()];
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
  const stats = options.stats ?? {
    total: exercises.length,
    missingImage: 0,
    missingVideo: 0,
    missingBoth: 0,
  };
  const calls: URL[] = [];
  /** Which instance proxy (`/instance/<name>/api/...`) each call went to. */
  const instances: string[] = [];
  const patches: { id: string; body: Record<string, unknown> }[] = [];
  const posts: { path: string; body?: Record<string, unknown> }[] = [];
  const deletes: string[] = [];
  const planner: Record<string, FakePlannerEntry[]> = options.planner ?? {};
  const datedPlans: Record<string, FakePlannerEntry[]> = options.datedPlans ?? {};
  const suggestions: FakeSuggestion[] = options.suggestions ?? [];
  const puts: { path: string; body?: Record<string, unknown> }[] = [];
  const habits: FakeHabit[] = options.habits ?? [];
  let goal: FakeGoal | null = options.goal ?? null;

  /** Story 19-03 — `/goal`, `/admin/goal`, `/weight-logs`. */
  function goalRoute(url: URL, method: string, body?: Record<string, unknown>): Response | undefined {
    const p = url.pathname;
    if (p === '/api/goal') return json(200, { data: goal });
    if (p === '/api/admin/goal' && method === 'PUT') {
      puts.push({ path: p, body });
      const checkpoints = (body?.checkpoints as FakeGoal['checkpoints'] | undefined) ?? [{ date: String(body?.targetDate), targetKg: Number(body?.targetWeightKg) }];
      goal = {
        startDate: String(body?.startDate),
        startWeightKg: Number(body?.startWeightKg),
        targetDate: String(body?.targetDate),
        targetWeightKg: Number(body?.targetWeightKg),
        weighInDay: String(body?.weighInDay ?? 'wed'),
        checkpoints,
        progress: goal?.progress ?? { latestWeighIn: null, checkpoint: null, onTrack: null, behindKg: null, daysLeft: 79 },
      };
      return json(200, { data: goal });
    }
    if (p === '/api/weight-logs') {
      const from = url.searchParams.get('from') ?? '';
      return json(200, { data: (options.weightLogs ?? []).filter((w) => w.date >= from).sort((a, b) => b.date.localeCompare(a.date)) });
    }
    return undefined;
  }

  /** Story 19-02 — the app's own habit endpoints (the admin key opens them). */
  function habitRoute(url: URL, method: string, body?: Record<string, unknown>): Response | undefined {
    const p = url.pathname;
    if (p === '/api/habits' && method === 'GET') return json(200, { data: habits });
    if (p === '/api/habits' && method === 'POST') {
      posts.push({ path: p, body });
      const created = { id: `h${habits.length + 1}`, streak: 0, note: null, group: 'daily', ...(body as object) } as FakeHabit;
      habits.push(created);
      return json(201, { data: created });
    }
    const history = p.match(/^\/api\/habits\/([^/]+)\/history$/);
    if (history) return json(200, { data: options.habitHistory?.[history[1]] ?? [] });
    const one = p.match(/^\/api\/habits\/([^/]+)$/);
    if (one && method === 'PATCH') {
      patches.push({ id: one[1], body: body ?? {} });
      const habit = habits.find((h) => h.id === one[1]);
      if (!habit) return json(404, { title: 'Not Found', status: 404, detail: 'Not found' });
      Object.assign(habit, body);
      return json(200, { data: habit });
    }
    if (one && method === 'DELETE') {
      deletes.push(p);
      const index = habits.findIndex((h) => h.id === one[1]);
      if (index >= 0) habits.splice(index, 1);
      return new Response(null, { status: 204 });
    }
    return undefined;
  }
  const diet = {
    defaultPlan: options.diet?.defaultPlan ?? null,
    weekdays: options.diet?.weekdays ?? {},
    dates: options.diet?.dates ?? {},
    rules: options.diet?.rules ?? [],
    foods: options.diet?.foods ?? [],
    unknownFoods: options.diet?.unknownFoods ?? [],
  };
  let nextMealId = 1;
  const withIds = (meals: FakeDietMeal[]) =>
    meals
      .map((m) => ({ ...m, id: m.id ?? `meal-${nextMealId++}`, prepNote: m.prepNote ?? null }))
      .sort((a, b) => a.time.localeCompare(b.time));

  /** Story 18-03 — the diet routes, mirroring the server's rules. */
  function dietRoute(url: URL, method: string, body?: Record<string, unknown>): Response | undefined {
    const p = url.pathname;
    if (p === '/api/admin/diet/plans' && method === 'GET') {
      return json(200, {
        data: {
          default: diet.defaultPlan ? { kind: 'default', key: 'default', meals: withIds(diet.defaultPlan) } : null,
          weekdays: Object.entries(diet.weekdays).map(([day, meals]) => ({ kind: 'weekday', key: day, day, meals: withIds(meals) })),
          dates: Object.entries(diet.dates).map(([date, meals]) => ({ kind: 'date', key: date, date, meals: withIds(meals) })),
        },
      });
    }
    const plan = p.match(/^\/api\/admin\/diet\/(default|weekdays\/(\w+)|dates\/([\d-]+))$/);
    if (plan && method === 'PUT') {
      puts.push({ path: p, body });
      const meals = withIds((body?.meals as FakeDietMeal[]) ?? []);
      if (plan[1] === 'default') diet.defaultPlan = meals;
      else if (plan[2]) diet.weekdays[plan[2]] = meals;
      else if (plan[3]) diet.dates[plan[3]] = meals;
      return json(200, { data: { kind: plan[2] ? 'weekday' : plan[3] ? 'date' : 'default', key: plan[2] ?? plan[3] ?? 'default', meals } });
    }
    if (plan && method === 'DELETE') {
      deletes.push(p);
      if (plan[2]) delete diet.weekdays[plan[2]];
      if (plan[3]) delete diet.dates[plan[3]];
      return new Response(null, { status: 204 });
    }
    if (p === '/api/diet/rules') return json(200, { data: { rules: diet.rules } });
    if (p === '/api/admin/diet/rules' && method === 'PUT') {
      puts.push({ path: p, body });
      diet.rules = (body?.rules as string[]) ?? [];
      return json(200, { data: { rules: diet.rules } });
    }
    if (p === '/api/admin/diet/unknown-foods') return json(200, { data: diet.unknownFoods });
    if (p === '/api/admin/diet/foods' && method === 'GET') {
      const search = (url.searchParams.get('search') ?? '').toLowerCase();
      const review = url.searchParams.get('needsReview') === 'true';
      const found = diet.foods
        .filter((f) => !review || f.needsReview)
        .filter((f) => !search || f.name.toLowerCase().includes(search) || f.aliases.some((a) => a.toLowerCase().includes(search)))
        .sort((a, b) => a.name.localeCompare(b.name));
      return json(200, { data: found });
    }
    if (p === '/api/admin/diet/foods' && method === 'POST') {
      posts.push({ path: p, body });
      const food = { id: `food-${diet.foods.length + 1}`, source: 'custom', sourceCode: null, needsReview: false, reviewReasons: [], editedFields: [], defaultServing: null, ...(body as object) } as unknown as FakeFood;
      diet.foods.push(food);
      return json(201, { data: food });
    }
    const foodId = p.match(/^\/api\/admin\/diet\/foods\/([^/]+)$/);
    if (foodId && method === 'PATCH') {
      patches.push({ id: foodId[1], body: body ?? {} });
      const food = diet.foods.find((f) => f.id === foodId[1]);
      if (!food) return json(404, { title: 'Not Found', status: 404, detail: 'Not found' });
      Object.assign(food, body);
      if (body?.needsReview === false) food.reviewReasons = [];
      return json(200, { data: food });
    }
    return undefined;
  }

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
        errors: [
          {
            field: s.field === 'image' ? 'imageUrl' : 'videoUrl',
            message: 'Not an image (got text/html)',
          },
        ],
      });
    }
    if (s.currentUrl && !replace) {
      return json(409, {
        type: '/problems/media-field-filled',
        title: 'Conflict',
        status: 409,
        detail: `${s.exerciseName} already has an image: ${s.currentUrl}`,
      });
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
    const unauthorized = json(401, {
      title: 'Unauthorized',
      status: 401,
      detail: 'Missing or invalid admin key',
    });
    if (key !== validKey) return unauthorized;

    if (url.pathname === '/api/admin/ping' && options.noAdminApi) {
      return json(404, { title: 'Not Found', status: 404, detail: 'Cannot GET /api/admin/ping' });
    }
    if (url.pathname === '/api/admin/ping') return json(200, { data: { status: 'ok' } });
    if (options.revoked) return unauthorized;
    const method = (init?.method ?? 'GET').toUpperCase();
    const dietBody = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined;
    const dietResponse = dietRoute(url, method, dietBody);
    if (dietResponse) return dietResponse;
    const habitResponse = habitRoute(url, method, dietBody);
    if (habitResponse) return habitResponse;
    const goalResponse = goalRoute(url, method, dietBody);
    if (goalResponse) return goalResponse;
    if (url.pathname === '/api/admin/exercises/stats') return json(200, { data: stats });
    // Story 17-05 — `/planner/dates…`, mirroring the server's rules: the
    // effective plan is the date's one-time plan, else its weekday's; the
    // first change copies the weekday plan.
    if (url.pathname === '/api/planner/dates') {
      const from = url.searchParams.get('from') ?? '';
      const to = url.searchParams.get('to') ?? '';
      const rows = [];
      for (let d = new Date(`${from}T12:00:00`); dateKey(d) <= to; d.setDate(d.getDate() + 1)) {
        const date = dateKey(d);
        const oneTime = datedPlans[date];
        rows.push({
          date,
          day: weekdayOf(date),
          isOneTime: !!oneTime,
          exerciseCount: (oneTime ?? planner[weekdayOf(date)] ?? []).length,
        });
      }
      return json(200, { data: rows });
    }
    const dateMatch = url.pathname.match(
      /^\/api\/planner\/dates\/(\d{4}-\d{2}-\d{2})(?:\/(move|exercises)(?:\/([^/]+))?)?$/,
    );
    if (dateMatch) {
      const [, date, action, entryId] = dateMatch;
      const body = init?.body
        ? (JSON.parse(String(init.body)) as Record<string, unknown>)
        : undefined;
      const effective = () => datedPlans[date] ?? planner[weekdayOf(date)] ?? [];
      const ensure = () => (datedPlans[date] ??= effective().map((e) => ({ ...e })));
      const view = () =>
        json(200, {
          data: {
            date,
            day: weekdayOf(date),
            isOneTime: !!datedPlans[date],
            exercises: effective(),
          },
        });
      if (!action && init?.method === 'DELETE') {
        deletes.push(url.pathname);
        delete datedPlans[date];
        return new Response(null, { status: 204 });
      }
      if (action === 'move' && init?.method === 'POST') {
        posts.push({ path: url.pathname, body });
        const to = String(body?.to);
        if (!datedPlans[date])
          return json(404, {
            title: 'Not Found',
            status: 404,
            detail: `${date} has no one-time plan to move`,
          });
        datedPlans[to] = datedPlans[date];
        delete datedPlans[date];
        return json(200, {
          data: { date: to, day: weekdayOf(to), isOneTime: true, exercises: datedPlans[to] },
        });
      }
      if (action === 'exercises' && init?.method === 'POST') {
        posts.push({ path: url.pathname, body });
        const found = exercises.find((e) => e.id === body?.exerciseId);
        if (!found)
          return json(404, { title: 'Not Found', status: 404, detail: 'Exercise not found' });
        if (effective().some((e) => e.exerciseId === found.id)) {
          return json(409, {
            title: 'Conflict',
            status: 409,
            detail: `Exercise ${found.id} is already in the plan for ${date}`,
          });
        }
        const entry = {
          id: `entry-${found.id}`,
          exerciseId: found.id,
          name: found.name,
          imageUrl: found.imageUrl,
          sets: 3,
          reps: 10,
          weight: null,
        };
        ensure().push(entry);
        return json(201, { data: entry });
      }
      if (
        action === 'exercises' &&
        entryId &&
        (init?.method === 'PATCH' || init?.method === 'DELETE')
      ) {
        const entries = ensure();
        const entry = entries.find((e) => e.id === entryId);
        if (!entry)
          return json(404, { title: 'Not Found', status: 404, detail: 'Entry not found' });
        if (init.method === 'PATCH') {
          patches.push({ id: entry.id, body: body ?? {} });
          Object.assign(entry, body);
          return json(200, { data: entry });
        }
        deletes.push(url.pathname);
        entries.splice(entries.indexOf(entry), 1);
        return new Response(null, { status: 204 });
      }
      return view();
    }
    // Story 14-01 — clone: append the source's entries, skipping duplicates.
    const cloneMatch = url.pathname.match(
      /^\/api\/planner\/(mon|tue|wed|thu|fri|sat|sun)\/clone-from\/(mon|tue|wed|thu|fri|sat|sun)$/,
    );
    if (cloneMatch && init?.method === 'POST') {
      posts.push({ path: url.pathname, body: undefined });
      const [, day, source] = cloneMatch;
      if (day === source)
        return json(400, {
          title: 'Bad Request',
          status: 400,
          detail: 'A day cannot be cloned into itself',
        });
      const target = (planner[day] ??= []);
      const fresh = (planner[source] ?? []).filter(
        (e) => !target.some((t) => t.exerciseId === e.exerciseId),
      );
      target.push(...fresh.map((e) => ({ ...e, id: `${e.id}-${day}` })));
      const skippedDuplicates = (planner[source] ?? []).length - fresh.length;
      return json(200, {
        data: { day, exercises: target, copied: fresh.length, skippedDuplicates, skippedHidden: 0 },
      });
    }
    const plannerMatch = url.pathname.match(
      /^\/api\/planner\/(mon|tue|wed|thu|fri|sat|sun)(?:\/exercises(?:\/([^/]+))?)?$/,
    );
    if (plannerMatch) {
      const [, day, entryId] = plannerMatch;
      const entries = (planner[day] ??= []);
      const body = init?.body
        ? (JSON.parse(String(init.body)) as Record<string, unknown>)
        : undefined;
      if (init?.method === 'POST') {
        posts.push({ path: url.pathname, body });
        const found = exercises.find((e) => e.id === body?.exerciseId);
        if (!found)
          return json(404, { title: 'Not Found', status: 404, detail: 'Exercise not found' });
        if (entries.some((e) => e.exerciseId === found.id)) {
          return json(409, {
            title: 'Conflict',
            status: 409,
            detail: `Exercise ${found.id} is already in ${day}'s plan`,
          });
        }
        const entry = {
          id: `entry-${found.id}`,
          exerciseId: found.id,
          name: found.name,
          imageUrl: found.imageUrl,
          sets: 3,
          reps: 10,
          weight: null,
        };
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
      return json(200, {
        data: pending,
        meta: {
          pagination: {
            totalItems: pending.length,
            itemsPerPage: 20,
            totalPages: 1,
            currentPage: 1,
          },
        },
      });
    }
    const suggestionAction = url.pathname.match(
      /^\/api\/admin\/media-suggestions\/([^/]+)(?:\/(approve|reject))?$/,
    );
    if (suggestionAction && init?.method === 'POST') {
      const body = init.body
        ? (JSON.parse(String(init.body)) as Record<string, unknown>)
        : undefined;
      posts.push({ path: url.pathname, body });
      const [, id, action] = suggestionAction;
      if (id === 'approve-batch') {
        const ids = (body?.ids as string[]) ?? [];
        const results = ids.map((sid) => {
          const res = approveSuggestion(sid, false);
          return res.ok
            ? { id: sid, status: 'approved' }
            : { id: sid, status: 'failed', message: `Could not approve ${sid}` };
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
      const body = init.body
        ? (JSON.parse(String(init.body)) as Record<string, unknown>)
        : undefined;
      posts.push({ path: url.pathname, body });
      if (url.pathname === '/api/admin/exercises') {
        const created = exercise({
          ...(body as Partial<AdminExercise>),
          id: `new-${exercises.length + 1}`,
          source: 'custom',
        });
        exercises.push(created);
        return json(201, { data: created });
      }
      // Story 13-08 — bulk hide/unhide.
      const allMatching = url.pathname.match(/^\/api\/admin\/exercises\/(hide|unhide)-matching$/);
      if (allMatching)
        return json(200, { data: { updated: options.totalItems ?? exercises.length } });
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
      if (!found)
        return json(404, { title: 'Not Found', status: 404, detail: 'Exercise not found' });
      if (init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body)) as Record<string, unknown>;
        patches.push({ id: found.id, body });
        // Mirrors the server's media check: any URL containing "bad" fails.
        const errors = (['imageUrl', 'videoUrl'] as const)
          .filter((f) => typeof body[f] === 'string' && (body[f] as string).includes('bad'))
          .map((field) => ({
            field,
            message:
              field === 'imageUrl'
                ? 'Not an image (got text/html)'
                : 'Not an MP4 video (got text/html)',
          }));
        if (errors.length)
          return json(422, {
            title: 'Unprocessable Entity',
            status: 422,
            detail: 'Media check failed',
            errors,
          });
        Object.assign(found, body, {
          editedFields: [...new Set([...found.editedFields, ...Object.keys(body)])],
        });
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
    puts,
    diet,
    planner,
    datedPlans,
    /** Query params of the most recent call to `path`. */
    lastQuery(path: string): URLSearchParams {
      const call = [...calls].reverse().find((u) => u.pathname === path);
      if (!call) throw new Error(`No call to ${path}`);
      return call.searchParams;
    },
  };
}
