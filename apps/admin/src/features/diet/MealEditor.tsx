import type { MealOption, PlanMeal } from './types';

const input = 'rounded-md border border-zinc-300 px-2 py-1 text-sm';

export function emptyOption(): MealOption {
  return { label: '', description: '', kcal: 0, protein: 0, carbs: 0, fat: 0 };
}

export function emptyMeal(): PlanMeal {
  return { time: '12:00', name: '', options: [emptyOption()], prepNote: null };
}

/** What the API takes: ids kept only when the meal already has one. */
export function toPayload(meals: PlanMeal[]): PlanMeal[] {
  return meals.map((m) => {
    const meal: PlanMeal = {
      time: m.time.trim(),
      name: m.name.trim(),
      prepNote: m.prepNote?.trim() ? m.prepNote.trim() : null,
      options: m.options.map((o) => ({
        label: o.label.trim(),
        description: o.description.trim(),
        kcal: Number(o.kcal) || 0,
        protein: Number(o.protein) || 0,
        carbs: Number(o.carbs) || 0,
        fat: Number(o.fat) || 0,
      })),
    };
    if (m.id) meal.id = m.id;
    return meal;
  });
}

const NUMBER_FIELDS = ['kcal', 'protein', 'carbs', 'fat'] as const;

/** Story 18-03 — edits one day's meals: time, name, options, prep note. */
export function MealEditor({ meals, onChange }: { meals: PlanMeal[]; onChange: (meals: PlanMeal[]) => void }) {
  const update = (index: number, patch: Partial<PlanMeal>) => onChange(meals.map((m, i) => (i === index ? { ...m, ...patch } : m)));
  const updateOption = (mi: number, oi: number, patch: Partial<MealOption>) =>
    update(mi, { options: meals[mi].options.map((o, i) => (i === oi ? { ...o, ...patch } : o)) });

  return (
    <div className="flex flex-col gap-3">
      {meals.map((meal, mi) => {
        const n = mi + 1;
        return (
          <section key={meal.id ?? `new-${mi}`} aria-label={`Meal ${n}`} className="rounded-xl border border-zinc-200 bg-white p-3">
            <div className="flex flex-wrap items-center gap-2">
              <input aria-label={`Meal ${n} time`} className={`${input} w-20`} placeholder="HH:mm" value={meal.time} onChange={(e) => update(mi, { time: e.target.value })} />
              <input aria-label={`Meal ${n} name`} className={`${input} flex-1`} placeholder="Breakfast" value={meal.name} onChange={(e) => update(mi, { name: e.target.value })} />
              <button type="button" className="text-sm text-red-600" aria-label={`Remove meal ${n}`} onClick={() => onChange(meals.filter((_, i) => i !== mi))}>
                Remove
              </button>
            </div>
            <div className="mt-2 flex flex-col gap-2">
              {meal.options.map((option, oi) => {
                const o = oi + 1;
                return (
                  <div key={oi} className="grid grid-cols-[8rem_1fr_repeat(4,4.5rem)_auto] items-center gap-2">
                    <input aria-label={`Meal ${n} option ${o} label`} className={input} placeholder="Vegetarian" value={option.label} onChange={(e) => updateOption(mi, oi, { label: e.target.value })} />
                    <input aria-label={`Meal ${n} option ${o} description`} className={input} placeholder="What to eat" value={option.description} onChange={(e) => updateOption(mi, oi, { description: e.target.value })} />
                    {NUMBER_FIELDS.map((field) => (
                      <input
                        key={field}
                        aria-label={`Meal ${n} option ${o} ${field}`}
                        title={field}
                        type="number"
                        min={0}
                        className={input}
                        value={option[field]}
                        onChange={(e) => updateOption(mi, oi, { [field]: e.target.value === '' ? 0 : Number(e.target.value) })}
                      />
                    ))}
                    <button
                      type="button"
                      className="text-xs text-zinc-500 disabled:opacity-30"
                      aria-label={`Remove option ${o} from meal ${n}`}
                      disabled={meal.options.length === 1}
                      onClick={() => update(mi, { options: meal.options.filter((_, i) => i !== oi) })}
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
              <div className="flex items-center gap-2">
                <button type="button" className="text-xs text-emerald-700" aria-label={`Add option to meal ${n}`} onClick={() => update(mi, { options: [...meal.options, emptyOption()] })}>
                  + Option
                </button>
                <input
                  aria-label={`Meal ${n} prep note`}
                  className={`${input} flex-1`}
                  placeholder="Prep note for the day before (optional)"
                  value={meal.prepNote ?? ''}
                  onChange={(e) => update(mi, { prepNote: e.target.value })}
                />
              </div>
            </div>
          </section>
        );
      })}
      <button type="button" className="self-start rounded-md border border-zinc-300 px-3 py-1 text-sm" onClick={() => onChange([...meals, emptyMeal()])}>
        Add meal
      </button>
    </div>
  );
}
