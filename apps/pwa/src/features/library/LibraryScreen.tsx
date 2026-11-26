import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { ExerciseRowCard } from '@/components/cards';
import { Icon } from '@/components/Icon';
import { AppHeader, Spinner } from '@/components/ui';
import { exercisesApi } from '@/core/api/endpoints';
import { parseTarget, targetLabel, targetQuery } from '@/features/planner/plannerTarget';

const BODY_PARTS = [
  'Chest', 'Back', 'Shoulders', 'Upper Arms', 'Forearms', 'Biceps', 'Triceps',
  'Thighs', 'Quadriceps', 'Hamstrings', 'Calves', 'Hips', 'Waist', 'Cardio', 'Neck',
  'Plyometrics', 'Weightlifting', 'Yoga', 'Full body', 'Stretching',
];
const PAGE_SIZE = 20;

/** The exercise catalog: search, body-part chips, infinite list. Opened from a
 * planner (`?target=…`) it becomes the picker for that day. */
export function LibraryScreen() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const target = parseTarget(params);
  const bodyPart = params.get('bodyPart');
  const [searchInput, setSearchInput] = useState(params.get('q') ?? '');
  const [search, setSearch] = useState(searchInput);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const list = useInfiniteQuery({
    queryKey: ['exercises', bodyPart, search],
    queryFn: ({ pageParam }) => exercisesApi.list({ bodyPart, search: search || undefined, page: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination.currentPage < last.pagination.totalPages ? last.pagination.currentPage + 1 : undefined),
  });

  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = sentinel.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
    }, { root: node.closest('.app-scroll'), rootMargin: '600px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [list]);

  const setBodyPart = (part: string | null) => {
    const next = new URLSearchParams(params);
    if (part) next.set('bodyPart', part);
    else next.delete('bodyPart');
    setParams(next, { replace: true });
  };

  const exercises = list.data?.pages.flatMap((p) => p.items) ?? [];
  const detailQuery = target ? `?${targetQuery(target)}` : '';

  return (
    <main className="screen">
      <AppHeader back={target ? true : undefined} />
      {target ? (
        <div className="pad" style={{ paddingBottom: 'var(--sm)' }}>
          <span className="pill pill-outline">{target.kind === 'date' && target.swap ? `SWAP IN · ${targetLabel(target)}` : `ADD TO ${targetLabel(target)}`}</span>
        </div>
      ) : null}
      <div className="stack gap-lg">
        <div className="pad" style={{ paddingTop: 'var(--sm)' }}>
          <label className="search">
            <Icon name="search" size={20} />
            <input type="search" placeholder="Search Exercises" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} autoCorrect="off" autoCapitalize="off" aria-label="Search exercises" id="library-search" />
          </label>
        </div>
        <div className="chip-row" role="tablist" aria-label="Body part">
          <button role="tab" aria-selected={!bodyPart} className={`chip${!bodyPart ? ' active' : ''}`} onClick={() => setBodyPart(null)}>ALL</button>
          {BODY_PARTS.map((part) => (
            <button key={part} role="tab" aria-selected={bodyPart === part} className={`chip${bodyPart === part ? ' active' : ''}`} onClick={() => setBodyPart(part)}>
              {part}
            </button>
          ))}
        </div>
        <div className="stack">
          {list.isError ? (
            <div className="empty">
              <span className="body-md">Failed to load exercises.</span>
              <button className="text-btn" onClick={() => void list.refetch()}>Retry</button>
            </div>
          ) : null}
          {exercises.map((exercise, index) => (
            <ExerciseRowCard key={exercise.id} exercise={exercise} alternate={index % 2 === 0} onClick={() => navigate(`/library/${exercise.id}${detailQuery}`)} />
          ))}
          {!list.isLoading && exercises.length === 0 && !list.isError ? (
            <div className="empty"><span className="body-md">No exercises match.</span></div>
          ) : null}
          <div ref={sentinel} />
          {list.isLoading || list.isFetchingNextPage ? (
            <div className="row center" style={{ padding: 'var(--md)' }}><Spinner /></div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
