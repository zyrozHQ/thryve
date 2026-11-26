import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { HABIT_ICON_NAME, Icon } from '@/components/Icon';
import { WeightTrendCard } from '@/components/WeightTrendCard';
import { AppHeader, OneTimePlanBadge, Spinner } from '@/components/ui';
import { habitsApi, workoutApi } from '@/core/api/endpoints';
import type { Habit } from '@/core/api/types';
import { isSameDay, startOfDay, todayYmd, weekDates, weekdayShort, weekOfLabel, ymd } from '@/core/dates';
import { groupHabits, scheduleLine, titleWithNote } from '@/core/domain';

/** The Workout tab's dashboard: weight trend, this week's strip, the selected
 * day's workout card, and today's habits to check off. */
export function WorkoutScreen() {
  const navigate = useNavigate();
  const today = startOfDay(new Date());
  const [selected, setSelected] = useState<Date>(today);
  const week = weekDates(today);
  const selectedYmd = ymd(selected);
  const isToday = isSameDay(selected, today);

  const weekSummary = useQuery({
    queryKey: ['week-summary', ymd(week[0])],
    queryFn: () => workoutApi.weekSummary(ymd(week[0]), ymd(week[6])),
  });
  const session = useQuery({
    queryKey: isToday ? ['workout-today'] : ['workout-day', selectedYmd],
    queryFn: () => (isToday ? workoutApi.today() : workoutApi.day(selectedYmd)),
  });

  const summaryFor = (date: Date) => weekSummary.data?.find((s) => s.date === ymd(date));
  const isRestDay = session.data?.isRestDay ?? false;
  const cardTitle = isRestDay ? 'REST DAY' : isToday ? "TODAY'S WORKOUT" : selected < today ? 'PAST WORKOUT' : 'UPCOMING WORKOUT';
  const canPlan = selected >= today;

  return (
    <main className="screen">
      <AppHeader />
      <div className="pad stack gap-xl" style={{ paddingTop: 'var(--lg)' }}>
        <WeightTrendCard />

        <div className="stack gap-xs">
          <h2 className="headline-lg" style={{ margin: 0 }}>READY FOR TODAY?</h2>
          <p className="body-md muted" style={{ margin: 0 }}>Crush your goals today.</p>
        </div>

        <section className="stack gap-sm">
          <span className="body-md muted">{weekOfLabel(week[0])}</span>
          <div className="row" style={{ gap: 6, padding: '4px 2px', margin: '0 -2px' }}>
            {week.map((date) => {
              const dayIsToday = isSameDay(date, today);
              const summary = summaryFor(date);
              const isSelected = isSameDay(date, selected);
              return (
                <button
                  key={ymd(date)}
                  onClick={() => setSelected(date)}
                  aria-pressed={isSelected}
                  aria-label={`${weekdayShort(date)} ${date.getDate()}${summary?.isRestDay ? ', rest day' : summary?.isLogged ? ', workout logged' : ''}`}
                  className="stack center gap-xs"
                  style={{
                    flex: '1 1 0',
                    minWidth: 0,
                    maxWidth: 64,
                    height: 84,
                    borderRadius: 'var(--radius-card)',
                    background: dayIsToday ? 'var(--card-active)' : 'var(--surface-container)',
                    boxShadow: isSelected ? 'inset 0 0 0 1.5px var(--primary)' : undefined,
                    transform: dayIsToday ? 'scale(1.05)' : undefined,
                  }}
                >
                  <span className="label-caps" style={{ color: dayIsToday ? 'var(--primary)' : 'var(--on-surface-variant)' }}>{weekdayShort(date)}</span>
                  <span className="headline-md" style={{ color: dayIsToday ? 'var(--primary)' : 'var(--on-surface)' }}>{date.getDate()}</span>
                  {summary?.isRestDay ? (
                    <Icon name="moon" size={9} className="muted" />
                  ) : (
                    <span style={{ width: 4, height: 4, borderRadius: '50%', background: summary?.isLogged ? 'var(--primary)' : 'transparent', boxShadow: summary?.isLogged ? undefined : 'inset 0 0 0 1px rgba(132,148,149,0.4)' }} />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section style={{ borderRadius: 'var(--radius-card)', overflow: 'hidden' }}>
          <div style={{ position: 'relative', height: 180 }}>
            <img src="/images/workout-card-hero.jpg" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, var(--surface), transparent)' }} />
            <div className="stack gap-xs" style={{ position: 'absolute', left: 'var(--md)', bottom: 'var(--md)', right: 'var(--md)' }}>
              {session.data?.isOneTime ? <span><OneTimePlanBadge /></span> : null}
              <h3 className="headline-lg" style={{ margin: 0 }}>{session.isLoading ? '…' : cardTitle}</h3>
            </div>
          </div>
          <div className="row gap-sm" style={{ padding: 'var(--md)', background: 'var(--card)' }}>
            <div className="stack grow" style={{ gap: 2 }}>
              <span className="label-caps muted">{isToday ? 'EXERCISES TODAY' : 'EXERCISES'}</span>
              <span className="body-lg">{session.data?.exercises.length ?? 0}</span>
            </div>
            {canPlan ? (
              <button className="btn btn-outline" onClick={() => navigate(`/plan/${selectedYmd}`)} aria-label="Plan this day">PLAN</button>
            ) : null}
            {!isRestDay ? (
              <button className="btn btn-dim" onClick={() => navigate(isToday ? '/workout/today' : `/workout/day/${selectedYmd}`)}>VIEW WORKOUTS</button>
            ) : null}
          </div>
        </section>

        <DailyHabits onEmpty={() => navigate('/habits')} />
      </div>
    </main>
  );
}

function DailyHabits({ onEmpty }: { onEmpty: () => void }) {
  const queryClient = useQueryClient();
  const date = todayYmd();
  const due = useQuery({ queryKey: ['habits-due', date], queryFn: () => habitsApi.due(date) });
  const [toggling, setToggling] = useState<Set<string>>(new Set());

  const toggle = useMutation({
    mutationFn: (habit: Habit) => (habit.isDone ? habitsApi.unmarkDone(habit.id, date) : habitsApi.markDone(habit.id, date)),
    onMutate: async (habit) => {
      setToggling((s) => new Set(s).add(habit.id));
      await queryClient.cancelQueries({ queryKey: ['habits-due', date] });
      const previous = queryClient.getQueryData<Habit[]>(['habits-due', date]);
      queryClient.setQueryData<Habit[]>(['habits-due', date], (list) =>
        list?.map((h) => (h.id === habit.id ? { ...h, isDone: !h.isDone, streak: h.repeat === 'once' ? 0 : Math.max(0, h.streak + (h.isDone ? -1 : 1)) } : h)),
      );
      return { previous };
    },
    onError: (_err, _habit, context) => {
      if (context?.previous) queryClient.setQueryData(['habits-due', date], context.previous);
    },
    onSettled: (_data, _err, habit) => {
      setToggling((s) => {
        const next = new Set(s);
        next.delete(habit.id);
        return next;
      });
      void queryClient.invalidateQueries({ queryKey: ['habits-due', date] });
      void queryClient.invalidateQueries({ queryKey: ['habits'] });
    },
  });

  return (
    <section className="stack gap-sm">
      <h2 className="headline-md" style={{ margin: 0 }}>DAILY HABITS</h2>
      {due.isLoading ? (
        <div className="skeleton" style={{ height: 88 }} />
      ) : !due.data?.length ? (
        <button className="card row gap-sm" onClick={onEmpty} style={{ textAlign: 'left' }}>
          <span className="body-md muted grow">No habits due today — view your habits</span>
          <Icon name="chevronRight" className="outline-text" />
        </button>
      ) : (
        groupHabits(due.data).map((group) => (
          <div key={group.title} className="stack gap-sm">
            <span className="section-label" style={{ paddingTop: 'var(--xs)' }}>{group.title}</span>
            {group.habits.map((habit) => {
              const busy = toggling.has(habit.id);
              const done = habit.isDone ?? false;
              return (
                <div key={habit.id} className="card row gap-md">
                  <span className="stack center" style={{ width: 48, color: 'var(--pink)' }}>
                    {habit.repeat === 'once' ? <Icon name="calendar" size={22} title="One time" /> : <span className="stat-value">{habit.streak}</span>}
                  </span>
                  <div className="stack grow" style={{ gap: 2 }}>
                    <span className="body-lg">{titleWithNote(habit)}</span>
                    <span className="body-md muted">{scheduleLine(habit)}</span>
                  </div>
                  <button
                    onClick={() => toggle.mutate(habit)}
                    disabled={busy}
                    aria-pressed={done}
                    aria-label={`${done ? 'Un-check' : 'Check off'} ${habit.name}`}
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      flex: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: done ? 'rgba(255,178,191,0.2)' : 'transparent',
                      boxShadow: `inset 0 0 0 2px ${done ? 'var(--pink)' : 'rgba(132,148,149,0.5)'}`,
                      color: done ? 'var(--pink)' : 'var(--on-surface-variant)',
                    }}
                  >
                    {busy ? <Spinner small /> : <Icon name={done ? 'check' : HABIT_ICON_NAME[habit.icon]} size={20} />}
                  </button>
                </div>
              );
            })}
          </div>
        ))
      )}
    </section>
  );
}
