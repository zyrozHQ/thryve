import { useState } from 'react';
import { useFoods, useMarkFoodReviewed, useSaveFood, useUnknownFoods } from './api';
import { DietNav } from './DietNav';
import { blankFood, FoodForm, foodToInput } from './FoodForm';
import type { Food, FoodInput } from './types';

type Editing = { id?: string; initial: FoodInput; title: string } | null;

/**
 * Story 18-03 — the food table the iPhone's food log is totalled from:
 * search, Needs review (seed outliers and estimates), edit, add, and the
 * food names people typed that matched nothing.
 */
export function FoodsPage() {
  const [search, setSearch] = useState('');
  const [needsReview, setNeedsReview] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const foods = useFoods(search, needsReview);
  const unknown = useUnknownFoods();
  const save = useSaveFood();
  const markReviewed = useMarkFoodReviewed();

  const onSave = async (input: FoodInput) => {
    try {
      await save.mutateAsync({ id: editing?.id, input });
      setMessage({ text: `Saved ${input.name}.`, error: false });
      setEditing(null);
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Save failed', error: true });
    }
  };

  const edit = (food: Food) => setEditing({ id: food.id, initial: foodToInput(food), title: `Edit ${food.name}` });

  return (
    <main className="mx-auto max-w-7xl p-4">
      <DietNav />
      <h1 className="mb-4 text-xl font-semibold">Food table</h1>

      {editing && <FoodForm key={editing.id ?? editing.title} initial={editing.initial} title={editing.title} saving={save.isPending} onSave={onSave} onCancel={() => setEditing(null)} />}
      {message && (
        <p role={message.error ? 'alert' : 'status'} className={`mb-2 text-sm ${message.error ? 'text-red-600' : 'text-zinc-600'}`}>
          {message.text}
        </p>
      )}

      <section aria-label="Unknown in logs" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3">
        <h2 className="mb-1 font-semibold">Unknown in logs</h2>
        {unknown.data?.length === 0 && <p className="text-sm text-zinc-600">Every logged food matched the table.</p>}
        <ul className="flex flex-wrap gap-2">
          {unknown.data?.map((u) => (
            <li key={u.name} className="flex items-center gap-2 rounded-md bg-white px-2 py-1 text-sm shadow-sm">
              <span>{u.name}</span>
              <span className="text-zinc-500">{u.count}×</span>
              <button type="button" className="text-emerald-700" aria-label={`Add ${u.name} as a food`} onClick={() => setEditing({ initial: blankFood(u.name), title: 'New food' })}>
                Add
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-1 text-xs text-zinc-500">Or add the name as an alias of an existing food (Edit → Aliases).</p>
      </section>

      <div className="mb-2 flex items-center gap-3">
        <input aria-label="Search foods" className="w-64 rounded-md border border-zinc-300 px-2 py-1 text-sm" placeholder="Search name or alias" value={search} onChange={(e) => setSearch(e.target.value)} />
        <label className="flex items-center gap-1 text-sm">
          <input type="checkbox" checked={needsReview} onChange={(e) => setNeedsReview(e.target.checked)} />
          Needs review only
        </label>
        <button type="button" className="ml-auto rounded-md bg-emerald-700 px-3 py-1 text-sm text-white" onClick={() => setEditing({ initial: blankFood(), title: 'New food' })}>
          Add food
        </button>
      </div>

      {foods.isLoading && <p>Loading…</p>}
      {foods.isError && <p role="alert">Couldn't load foods.</p>}
      {foods.data && (
        <table aria-label="Foods" className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-zinc-500">
            <tr>
              <th className="py-1">Food</th>
              <th>Source</th>
              <th>kcal / 100 g</th>
              <th>Protein / 100 g</th>
              <th>Servings</th>
              <th>Review</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {foods.data.map((f) => (
              <tr key={f.id} className="border-t border-zinc-200">
                <td className="py-1">
                  <div className="font-medium">{f.name}</div>
                  {f.aliases.length > 0 && <div className="text-xs text-zinc-500">{f.aliases.join(', ')}</div>}
                </td>
                <td className="text-xs">
                  {f.source}
                  {f.sourceCode ? ` · ${f.sourceCode}` : ''}
                </td>
                <td>{f.per100g.kcal}</td>
                <td>{f.per100g.protein}</td>
                <td className="text-xs">
                  {f.servings.map((s) => `${s.unit} ${s.grams} g${s.unit === f.defaultServing ? ' (default)' : ''}`).join(' · ')}
                </td>
                <td className="text-xs text-amber-700">{f.reviewReasons.join('; ')}</td>
                <td className="whitespace-nowrap text-right">
                  {f.needsReview && (
                    <button type="button" className="mr-2 text-xs text-emerald-700" aria-label={`Mark ${f.name} reviewed`} onClick={() => markReviewed.mutate(f.id)}>
                      Reviewed
                    </button>
                  )}
                  <button type="button" className="text-xs underline" aria-label={`Edit ${f.name}`} onClick={() => edit(f)}>
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
