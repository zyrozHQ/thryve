import { useState } from 'react';
import type { Food, FoodInput } from './types';

const input = 'rounded-md border border-zinc-300 px-2 py-1 text-sm';
const NUTRIENTS = ['kcal', 'protein', 'carbs', 'fat', 'fibre'] as const;

export function blankFood(name = ''): FoodInput {
  return { name, aliases: [], per100g: { kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 }, servings: [{ unit: '', grams: 100 }], defaultServing: null };
}

export function foodToInput(food: Food): FoodInput {
  return {
    name: food.name,
    aliases: [...food.aliases],
    per100g: { ...food.per100g },
    servings: food.servings.map((s) => ({ ...s })),
    defaultServing: food.defaultServing,
  };
}

/** Story 18-03 — add or edit a food: name, aliases, nutrients per 100 g,
 * servings (unit + grams) and the default serving. */
export function FoodForm({
  initial,
  title,
  saving,
  onSave,
  onCancel,
}: {
  initial: FoodInput;
  title: string;
  saving: boolean;
  onSave: (input: FoodInput) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<FoodInput>(initial);
  const [aliases, setAliases] = useState(initial.aliases.join(', '));

  const setServing = (index: number, patch: Partial<FoodInput['servings'][number]>) =>
    setForm({ ...form, servings: form.servings.map((s, i) => (i === index ? { ...s, ...patch } : s)) });

  const submit = () => {
    const servings = form.servings.filter((s) => s.unit.trim()).map((s) => ({ unit: s.unit.trim(), grams: Number(s.grams) || 0 }));
    const defaultServing = form.defaultServing && servings.some((s) => s.unit === form.defaultServing) ? form.defaultServing : (servings[0]?.unit ?? null);
    onSave({
      name: form.name.trim(),
      aliases: aliases.split(',').map((a) => a.trim()).filter(Boolean),
      per100g: form.per100g,
      servings,
      defaultServing,
    });
  };

  return (
    <section aria-label={title} className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4">
      <h2 className="mb-2 font-semibold">{title}</h2>
      <div className="flex flex-wrap gap-2">
        <input aria-label="Food name" className={`${input} w-64`} placeholder="Food name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input aria-label="Aliases" className={`${input} flex-1`} placeholder="Aliases, comma separated (dosai, plain dosa)" value={aliases} onChange={(e) => setAliases(e.target.value)} />
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {NUTRIENTS.map((n) => (
          <label key={n} className="flex items-center gap-1 text-sm">
            <input
              aria-label={`${n} per 100 g`}
              type="number"
              min={0}
              step="0.1"
              className={`${input} w-20`}
              value={form.per100g[n]}
              onChange={(e) => setForm({ ...form, per100g: { ...form.per100g, [n]: e.target.value === '' ? 0 : Number(e.target.value) } })}
            />
            {n}
          </label>
        ))}
        <span className="self-center text-xs text-zinc-500">per 100 g</span>
      </div>
      <div className="mt-2 flex flex-col gap-1">
        {form.servings.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <input aria-label={`Serving ${i + 1} unit`} className={`${input} w-40`} placeholder="dosa, cup, bowl" value={s.unit} onChange={(e) => setServing(i, { unit: e.target.value })} />
            <input aria-label={`Serving ${i + 1} grams`} type="number" min={1} className={`${input} w-24`} value={s.grams} onChange={(e) => setServing(i, { grams: e.target.value === '' ? 0 : Number(e.target.value) })} />
            <span className="text-xs text-zinc-500">g</span>
            <button type="button" className="text-xs text-red-600" aria-label={`Remove serving ${i + 1}`} onClick={() => setForm({ ...form, servings: form.servings.filter((_, j) => j !== i) })}>
              ✕
            </button>
          </div>
        ))}
        <div className="flex items-center gap-3">
          <button type="button" className="text-xs text-emerald-700" onClick={() => setForm({ ...form, servings: [...form.servings, { unit: '', grams: 100 }] })}>
            + Serving
          </button>
          <label className="flex items-center gap-1 text-sm">
            Default serving
            <select aria-label="Default serving" className={input} value={form.defaultServing ?? ''} onChange={(e) => setForm({ ...form, defaultServing: e.target.value || null })}>
              <option value="">(first serving)</option>
              {form.servings
                .filter((s) => s.unit.trim())
                .map((s) => (
                  <option key={s.unit} value={s.unit}>
                    {s.unit}
                  </option>
                ))}
            </select>
          </label>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" className="rounded-md bg-zinc-900 px-3 py-1 text-sm text-white disabled:opacity-50" disabled={saving || !form.name.trim()} onClick={submit}>
          Save food
        </button>
        <button type="button" className="rounded-md border border-zinc-300 px-3 py-1 text-sm" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}
