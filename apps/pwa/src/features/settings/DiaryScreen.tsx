import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Icon } from '@/components/Icon';
import { AppHeader, Spinner } from '@/components/ui';
import { workoutApi } from '@/core/api/endpoints';
import type { WorkoutSessionSummary } from '@/core/api/types';
import { addDays, ymd } from '@/core/dates';

const RANGES = [
  { id: '7', title: 'Last 7 Days', days: 7 },
  { id: '30', title: 'Last 30 Days', days: 30 },
  { id: '90', title: 'Last 90 Days', days: 90 },
  { id: 'all', title: 'All Time', days: null },
] as const;

/** Settings › Workout Diary: completed workouts, searchable, by date range. */
export function DiaryScreen() {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [range, setRange] = useState<(typeof RANGES)[number]['id']>('30');
  const days = RANGES.find((r) => r.id === range)?.days ?? null;
  const from = days ? ymd(addDays(new Date(), -days)) : null;

  useEffect(() => {
    const t = window.setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const ledger = useInfiniteQuery({
    queryKey: ['ledger', search, from],
    queryFn: ({ pageParam }) => workoutApi.ledger({ search: search || undefined, from, page: pageParam, limit: 20 }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination.currentPage < last.pagination.totalPages ? last.pagination.currentPage + 1 : undefined),
  });
  const sessions = ledger.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <main className="screen">
      <AppHeader back />
      <div className="pad stack gap-lg" style={{ paddingTop: 'var(--md)' }}>
        <h1 className="headline-lg" style={{ margin: 0 }}>WORKOUT LEDGER</h1>
        <label className="search" style={{ borderRadius: 'var(--radius)' }}>
          <Icon name="search" size={20} />
          <input type="search" placeholder="Search Workouts" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} aria-label="Search workouts" id="diary-search" />
        </label>
        <select className="field" value={range} onChange={(e) => setRange(e.target.value as typeof range)} aria-label="Date range" id="diary-range" style={{ font: '500 16px/24px var(--font-body)', padding: 'var(--sm) var(--md)' }}>
          {RANGES.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
        </select>
        <div className="stack gap-sm">
          {sessions.map((s, i) => <LedgerRow key={s.id} session={s} mostRecent={i === 0} onClick={() => navigate(`/progress/diary/${s.id}`)} />)}
        </div>
        {ledger.isLoading || ledger.isFetchingNextPage ? (
          <div className="row center"><Spinner /></div>
        ) : ledger.hasNextPage ? (
          <button className="btn btn-secondary btn-block" onClick={() => void ledger.fetchNextPage()}>LOAD PREVIOUS LOGS</button>
        ) : null}
        {!ledger.isLoading && sessions.length === 0 ? (
          <div className="empty">
            <Icon name="tray" size={36} />
            <span className="body-md">No completed workouts yet</span>
          </div>
        ) : null}
      </div>
    </main>
  );
}

function LedgerRow({ session, mostRecent, onClick }: { session: WorkoutSessionSummary; mostRecent: boolean; onClick: () => void }) {
  return (
    <button className="row gap-md" onClick={onClick} style={{ position: 'relative', padding: 'var(--md)', borderRadius: 'var(--radius-card)', background: mostRecent ? 'var(--surface-high)' : 'var(--surface-container)', textAlign: 'left' }}>
      {mostRecent ? <span style={{ position: 'absolute', left: 2, top: 8, bottom: 8, width: 4, borderRadius: 2, background: 'var(--primary)' }} /> : null}
      <span style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--primary)', color: 'var(--on-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
        <Icon name="dumbbell" size={20} />
      </span>
      <span className="stack grow gap-xs" style={{ minWidth: 0 }}>
        <span className="row gap-xs" style={{ flexWrap: 'wrap' }}>
          <span className="body-lg">{session.name}</span>
          <span className="pill" style={{ background: 'rgba(0,240,255,0.3)', color: 'var(--on-surface)', padding: '2px var(--sm)' }}>{session.category}</span>
        </span>
        <span className="label-caps muted">{session.date} · {session.time}</span>
      </span>
      <span className="stack" style={{ alignItems: 'flex-end' }}>
        <span className="headline-md primary-text">{session.exerciseCount}</span>
        <span className="label-caps outline-text" style={{ fontSize: 10 }}>EXERCISES</span>
      </span>
    </button>
  );
}
