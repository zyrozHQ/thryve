import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { HabitRowCard } from '@/components/cards';
import { Icon } from '@/components/Icon';
import { AppHeader, Fab } from '@/components/ui';
import { habitsApi } from '@/core/api/endpoints';
import { groupHabits } from '@/core/domain';

/** Every habit, grouped Daily / Supplements / Health / Other / One time. */
export function HabitsScreen() {
  const navigate = useNavigate();
  const habits = useQuery({ queryKey: ['habits'], queryFn: habitsApi.list });
  const sections = groupHabits(habits.data ?? []);

  return (
    <main className="screen">
      <AppHeader />
      {habits.isLoading ? (
        <div className="pad stack gap-sm" style={{ paddingTop: 'var(--lg)' }}>
          <div className="skeleton" style={{ height: 180 }} />
          <div className="skeleton" style={{ height: 180 }} />
        </div>
      ) : habits.isError ? (
        <div className="empty">
          <span className="body-md">Couldn't load your habits.</span>
          <button className="text-btn" onClick={() => void habits.refetch()}>Retry</button>
        </div>
      ) : sections.length === 0 ? (
        <div className="empty" style={{ minHeight: '60vh', justifyContent: 'center' }}>
          <Icon name="checkCircle" size={40} />
          <span className="headline-md" style={{ color: 'var(--on-surface)' }}>No habits yet</span>
          <span className="body-md">Tap + to create your first one</span>
        </div>
      ) : (
        <div className="stack">
          {sections.map((section) => (
            <section key={section.title} className="stack">
              <span className="pad section-label" style={{ paddingTop: 'var(--lg)', paddingBottom: 'var(--sm)' }}>{section.title}</span>
              {section.habits.map((habit, i) => (
                <HabitRowCard key={habit.id} habit={habit} alternate={i % 2 === 0} onClick={() => navigate(`/habits/${habit.id}`)} />
              ))}
            </section>
          ))}
        </div>
      )}
      <Fab label="New habit" onClick={() => navigate('/habits/new')} />
    </main>
  );
}
