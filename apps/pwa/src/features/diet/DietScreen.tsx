import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/Icon';
import { AppHeader, ConfirmDialog, Sheet, Spinner, useToast } from '@/components/ui';
import { dietApi } from '@/core/api/endpoints';
import type { DietDay, ExtraLog, MealLog, PlanMeal, PrepNote } from '@/core/api/types';
import { addDays, dietDateTitle, startOfDay, weekdayLong, ymd } from '@/core/dates';
import { int } from '@/core/format';
import { pushPreferences, updatePushPreferences } from '@/core/push';
import { FoodLogSheet, type LogTarget } from './FoodLogSheet';

/** The diet plan for any date; today's meals can be logged (as planned, or
 * by picking foods) and extras added. Past and future dates are read-only. */
export function DietScreen() {
  const queryClient = useQueryClient();
  const today = startOfDay(new Date());
  const [selected, setSelected] = useState(today);
  const date = ymd(selected);
  const isToday = date === ymd(today);
  const isFuture = selected > today;
  const key = ['diet-day', date];

  const day = useQuery({ queryKey: key, queryFn: () => dietApi.day(date) });
  const rules = useQuery({ queryKey: ['diet-rules'], queryFn: dietApi.rules });
  const [rulesOpen, setRulesOpen] = useState(false);
  const [logging, setLogging] = useState<LogTarget | null>(null);
  const [mealMenu, setMealMenu] = useState<PlanMeal | null>(null);
  const [deletingExtra, setDeletingExtra] = useState<ExtraLog | null>(null);
  const [writing, setWriting] = useState(false);
  const [toast, showToast] = useToast();
  const [mealReminders, setMealReminders] = useState<boolean | null>(null);

  useEffect(() => {
    void pushPreferences().then((p) => setMealReminders(p ? p.mealReminders : null)).catch(() => setMealReminders(null));
  }, []);

  const apply = (next: DietDay) => queryClient.setQueryData(['diet-day', next.date], next);
  const write = async (op: () => Promise<DietDay>) => {
    if (!isToday || writing) return;
    setWriting(true);
    try {
      apply(await op());
    } catch {
      showToast("Couldn't save that. Try again.");
    } finally {
      setWriting(false);
    }
  };

  const toggleMealReminders = async () => {
    if (mealReminders === null) {
      showToast('Turn on notifications in Settings › Notifications first.');
      return;
    }
    const next = !mealReminders;
    const saved = await updatePushPreferences({ mealReminders: next }).catch(() => null);
    if (saved) {
      setMealReminders(saved.mealReminders);
      showToast(saved.mealReminders ? 'Meal reminders on — 10 minutes before each meal.' : 'Meal reminders off.');
    }
  };

  const d = day.data;
  const logFor = (meal: PlanMeal) => d?.logs.find((l) => l.mealId === meal.id);
  const orphanLogs = d ? d.logs.filter((l) => !d.meals.some((m) => m.id === l.mealId)) : [];
  const getReady: PrepNote[] = !d ? [] : isToday ? d.nextDayPrep : isFuture ? d.meals.filter((m) => m.prepNote).map((m) => ({ time: m.time, mealName: m.name, prepNote: m.prepNote as string })) : [];
  const sourceLabel = d?.source === 'weekday' ? `${weekdayLong(selected)} plan` : d?.source === 'date' ? 'Plan for this date' : null;
  const pair = (planned: number, actual: number, unit: string) => (isFuture ? `${int(planned)}${unit}` : `${int(planned)} · ${int(actual)}${unit}`);

  return (
    <main className="screen">
      <AppHeader
        title="DIET"
        trailing={
          <button className="icon-btn" onClick={() => void toggleMealReminders()} aria-label={mealReminders ? 'Turn meal reminders off' : 'Turn meal reminders on'}>
            <Icon name={mealReminders ? 'bell' : 'bellOff'} className={mealReminders ? 'primary-text' : 'outline-text'} />
          </button>
        }
      />
      <div className="pad stack gap-lg" style={{ paddingTop: 'var(--md)' }}>
        <div className="stack center" style={{ position: 'relative', paddingBottom: isToday ? 0 : 'var(--lg)' }}>
          <div className="row" style={{ width: '100%' }}>
            <button className="icon-btn" onClick={() => setSelected(addDays(selected, -1))} aria-label="Previous day"><Icon name="chevronLeft" /></button>
            <div className="stack center grow" style={{ gap: 2 }}>
              <span className="headline-md">{dietDateTitle(selected, today)}</span>
              {!isToday ? <span className="label-caps outline-text">{isFuture ? 'PLAN · READ ONLY' : 'PAST · READ ONLY'}</span> : null}
            </div>
            <button className="icon-btn" onClick={() => setSelected(addDays(selected, 1))} aria-label="Next day"><Icon name="chevronRight" /></button>
          </div>
          {!isToday ? (
            <button className="pill pill-primary" style={{ position: 'absolute', bottom: -8, padding: '6px var(--md)' }} onClick={() => setSelected(today)}>TODAY</button>
          ) : null}
        </div>

        {day.isLoading ? (
          <div className="row center" style={{ paddingTop: 'var(--xl)' }}><Spinner /></div>
        ) : day.isError ? (
          <div className="stack center gap-sm" style={{ paddingTop: 'var(--xl)' }}>
            <span className="body-md muted">Couldn't load the diet plan.</span>
            <button className="text-btn" onClick={() => void day.refetch()}>RETRY</button>
          </div>
        ) : !d || d.source === 'none' ? (
          <p className="card-container body-md muted" style={{ margin: 0 }}>No diet plan yet — set one up in the admin app.</p>
        ) : (
          <>
            <section className="card-container stack gap-xs">
              <div className="row">
                <span className="label-caps outline-text grow">{isFuture ? 'PLANNED' : 'PLANNED · ACTUAL'}</span>
                {sourceLabel ? <span className="label-caps outline-text">{sourceLabel.toUpperCase()}</span> : null}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--sm)' }}>
                {[
                  [pair(d.plannedTotals.kcal, d.actualTotals.kcal, ''), 'KCAL'],
                  [pair(d.plannedTotals.protein, d.actualTotals.protein, ' g'), 'PROTEIN'],
                  [pair(d.plannedTotals.carbs, d.actualTotals.carbs, ' g'), 'CARBS'],
                  [pair(d.plannedTotals.fat, d.actualTotals.fat, ' g'), 'FAT'],
                ].map(([value, label]) => (
                  <div key={label} className="stack" style={{ minWidth: 0 }}>
                    <span className="headline-md tabular" style={{ fontSize: 'clamp(16px, 5vw, 24px)' }}>{value}</span>
                    <span className="label-caps outline-text" style={{ fontSize: 10 }}>{label}</span>
                  </div>
                ))}
              </div>
              {d.meals.length > 0 && !isFuture ? <span className="label-caps muted">{d.loggedMealCount} OF {d.meals.length} MEALS LOGGED</span> : null}
            </section>

            {d.meals.length === 0 ? <p className="card-container body-md muted" style={{ margin: 0 }}>No meals planned for this date.</p> : null}

            {getReady.length > 0 ? (
              <section className="card-high stack gap-sm">
                <span className="row gap-xs label-caps volt-text"><Icon name="bag" size={16} /> {(isToday ? 'Get ready for tomorrow' : 'Get ready').toUpperCase()}</span>
                {getReady.map((item) => (
                  <div key={`${item.time}-${item.mealName}`} className="stack" style={{ gap: 2 }}>
                    <span className="body-md">{item.prepNote}</span>
                    <span className="label-caps outline-text">{item.mealName} · {item.time}</span>
                  </div>
                ))}
              </section>
            ) : null}

            {d.meals.length > 0 ? (
              <div className="stack gap-gutter">
                {d.meals.map((meal) => {
                  const log = logFor(meal);
                  return (
                    <div key={meal.id} className="stack">
                      <MealCard
                        meal={meal}
                        trailing={
                          isToday ? (
                            <button className={`pill ${log ? 'pill-volt' : 'pill-muted'}`} style={{ padding: '6px var(--sm)' }} onClick={() => setMealMenu(meal)} disabled={writing}>
                              {log ? 'DONE' : 'LOG'}
                            </button>
                          ) : null
                        }
                        joined={!!log}
                      />
                      {log ? <LogSummary log={log} /> : null}
                    </div>
                  );
                })}
                {orphanLogs.map((log) => (
                  <div key={log.mealId} className="stack gap-xs">
                    <span className="label-caps outline-text">{log.mealTime} {log.mealName.toUpperCase()}</span>
                    <LogSummary log={log} standalone />
                  </div>
                ))}
              </div>
            ) : null}

            {isToday || d.extras.length > 0 ? (
              <section className="card-container stack gap-sm">
                <div className="row">
                  <span className="section-label grow">EXTRAS</span>
                  {isToday ? (
                    <button className="link-btn" onClick={() => setLogging({ kind: 'extra' })}><Icon name="plus" size={16} /> ADD EXTRA</button>
                  ) : null}
                </div>
                {d.extras.map((extra) => (
                  <div key={extra.id} className="row gap-sm" style={{ alignItems: 'flex-start' }}>
                    <div className="stack grow" style={{ gap: 2 }}>
                      <span className="body-md">{extra.rawText ?? extra.items.map((i) => i.foodName ?? i.food).join(', ')}</span>
                      <span className="label-caps outline-text">{int(extra.totals.kcal)} kcal · {int(extra.totals.protein)} g protein</span>
                    </div>
                    {isToday ? (
                      <button className="icon-btn outline-text" onClick={() => setDeletingExtra(extra)} aria-label="Delete extra"><Icon name="trash" size={20} /></button>
                    ) : null}
                  </div>
                ))}
              </section>
            ) : null}
          </>
        )}

        {rules.data?.length ? (
          <section className="card-container stack gap-sm">
            <button className="row" onClick={() => setRulesOpen(!rulesOpen)} aria-expanded={rulesOpen}>
              <span className="label-caps muted grow" style={{ textAlign: 'left' }}>FOOD RULES</span>
              <Icon name={rulesOpen ? 'chevronDown' : 'chevronRight'} className="outline-text" size={20} />
            </button>
            {rulesOpen
              ? rules.data.map((rule) => (
                  <span key={rule} className="row gap-sm body-md" style={{ alignItems: 'flex-start' }}>
                    <Icon name="seal" size={18} className="volt-text" />
                    <span className="grow">{rule}</span>
                  </span>
                ))
              : null}
          </section>
        ) : null}
      </div>

      {mealMenu ? (
        <Sheet title={mealMenu.name} onClose={() => setMealMenu(null)}>
          <div className="menu-list">
            {mealMenu.options.map((option) => (
              <button
                key={option.label}
                onClick={() => {
                  const meal = mealMenu;
                  setMealMenu(null);
                  void write(() => dietApi.logAsPlanned(date, meal.id, option.label));
                }}
              >
                Ate as planned{mealMenu.options.length > 1 ? `: ${option.label}` : ''}
              </button>
            ))}
            <button onClick={() => { setLogging({ kind: 'meal', id: mealMenu.id, name: mealMenu.name }); setMealMenu(null); }}>Log what I ate…</button>
            {logFor(mealMenu) ? (
              <button className="destructive" onClick={() => { const meal = mealMenu; setMealMenu(null); void write(() => dietApi.clearLog(date, meal.id)); }}>Clear</button>
            ) : null}
          </div>
        </Sheet>
      ) : null}

      {logging ? (
        <FoodLogSheet
          target={logging}
          date={date}
          onClose={() => setLogging(null)}
          onSaved={(next) => {
            apply(next);
            setLogging(null);
          }}
        />
      ) : null}

      {deletingExtra ? (
        <ConfirmDialog
          title="Delete this extra?"
          confirmLabel="Delete"
          destructive
          onCancel={() => setDeletingExtra(null)}
          onConfirm={() => {
            const extra = deletingExtra;
            setDeletingExtra(null);
            void write(() => dietApi.deleteExtra(date, extra.id));
          }}
        />
      ) : null}
      {toast}
    </main>
  );
}

function MealCard({ meal, trailing, joined }: { meal: PlanMeal; trailing: React.ReactNode; joined: boolean }) {
  return (
    <section className="card-container stack gap-sm" style={joined ? { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 } : undefined}>
      <div className="row gap-sm" style={{ alignItems: 'baseline' }}>
        <span className="label-caps primary-text">{meal.time}</span>
        <span className="headline-md grow">{meal.name.toUpperCase()}</span>
        {trailing}
      </div>
      {meal.options.map((option) => (
        <div key={option.label} className="stack" style={{ gap: 2 }}>
          {meal.options.length > 1 ? <span className="label-caps outline-text">{option.label.toUpperCase()}</span> : null}
          <span className="body-md">{option.description}</span>
          <span className="label-caps muted">{int(option.kcal)} kcal · {int(option.protein)} g protein</span>
        </div>
      ))}
    </section>
  );
}

function amount(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function LogSummary({ log, standalone }: { log: MealLog; standalone?: boolean }) {
  return (
    <div className="stack" style={{ gap: 2, padding: 'var(--sm) var(--md)', background: 'var(--surface-low)', borderRadius: standalone ? 'var(--radius-card)' : '0 0 var(--radius-card) var(--radius-card)' }}>
      {log.kind === 'as_planned' ? (
        <span className="body-md volt-text">Ate as planned{log.optionLabel ? ` · ${log.optionLabel}` : ''}</span>
      ) : (
        log.items.map((item, i) => (
          <span key={i} className="row body-md">
            <span className="grow">{amount(item.amount)} {item.foodName ?? item.food}</span>
            <span className="muted">{item.nutrients ? `${int(item.nutrients.kcal)} kcal` : 'Not in food table'}</span>
          </span>
        ))
      )}
      <span className="label-caps muted">{int(log.totals.kcal)} kcal · {int(log.totals.protein)} g protein</span>
    </div>
  );
}
