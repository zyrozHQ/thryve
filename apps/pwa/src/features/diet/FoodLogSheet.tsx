import { useEffect, useState } from 'react';
import { Icon } from '@/components/Icon';
import { Sheet, Spinner } from '@/components/ui';
import { dietApi } from '@/core/api/endpoints';
import type { CalculatedItem, DietDay, FoodItemInput, FoodSummary, Nutrients } from '@/core/api/types';
import { int } from '@/core/format';

export type LogTarget = { kind: 'meal'; id: string; name: string } | { kind: 'extra' };

const ZERO: Nutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 };
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

/** "Log what I ate" — pick foods from the food table, set amounts, see the
 * numbers, save. (The iPhone's manual-entry path; free text needs Apple's
 * on-device model, which the web doesn't have.) */
export function FoodLogSheet({ target, date, onClose, onSaved }: { target: LogTarget; date: string; onClose: () => void; onSaved: (day: DietDay) => void }) {
  const [items, setItems] = useState<CalculatedItem[]>([]);
  const [totals, setTotals] = useState<Nutrients>(ZERO);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState<'add' | number | null>(null);

  const recalculate = async (inputs: FoodItemInput[]) => {
    if (inputs.length === 0) {
      setItems([]);
      setTotals(ZERO);
      return;
    }
    setBusy(true);
    try {
      const result = await dietApi.calculate(inputs);
      setItems(result.items);
      setTotals(result.totals);
      setMessage(null);
    } catch {
      setMessage("Couldn't work out the numbers. Check your connection.");
    } finally {
      setBusy(false);
    }
  };
  const inputs = () => items.map((i) => i.input);

  const save = async () => {
    if (items.length === 0) {
      setMessage('Add at least one food.');
      return;
    }
    setSaving(true);
    try {
      const day = target.kind === 'meal' ? await dietApi.logItems(date, target.id, inputs()) : await dietApi.addExtra(date, inputs());
      onSaved(day);
    } catch {
      setMessage("Couldn't save that. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const onPick = (food: FoodSummary) => {
    const current = inputs();
    if (picking === 'add') void recalculate([...current, { food: food.name, amount: 1 }]);
    else if (typeof picking === 'number') void recalculate(current.map((input, i) => (i === picking ? { food: food.name, amount: input.amount } : input)));
    setPicking(null);
  };

  if (picking !== null) return <FoodSearchSheet onPick={onPick} onClose={() => setPicking(null)} />;

  return (
    <Sheet
      title={target.kind === 'meal' ? `Log ${target.name}` : 'Add extra'}
      onClose={onClose}
      right={
        <button className="text-btn strong" disabled={items.length === 0 || saving || busy} onClick={() => void save()}>
          {saving ? <Spinner small /> : 'Save'}
        </button>
      }
    >
      <div className="stack gap-gutter">
        {message ? <span className="body-md pink-text">{message}</span> : null}
        <div className="row">
          <span className="section-label grow">ITEMS</span>
          <span className="label-caps muted">{busy ? <Spinner small /> : `${int(totals.kcal)} kcal · ${int(totals.protein)} g protein`}</span>
        </div>
        {items.map((item, index) => (
          <div key={`${item.input.food}-${index}`} className="card-container stack gap-xs">
            <div className="row gap-sm">
              <span className="body-lg grow">{item.foodName ?? item.input.food}</span>
              <button className="icon-btn outline-text" onClick={() => void recalculate(inputs().filter((_, i) => i !== index))} aria-label={`Remove ${item.foodName ?? item.input.food}`}>
                <Icon name="xCircle" size={22} />
              </button>
            </div>
            <div className="row gap-sm">
              <span className="body-md grow">{fmt(item.input.amount)} {item.unit ?? item.input.unit ?? 'serving'}</span>
              <div className="row" style={{ background: 'var(--surface-high)', borderRadius: 'var(--radius)' }}>
                <button className="icon-btn" disabled={item.input.amount <= 0.5 || busy} aria-label="Less" onClick={() => void recalculate(inputs().map((x, i) => (i === index ? { ...x, amount: Math.max(0.5, x.amount - 0.5) } : x)))}>−</button>
                <button className="icon-btn" disabled={item.input.amount >= 50 || busy} aria-label="More" onClick={() => void recalculate(inputs().map((x, i) => (i === index ? { ...x, amount: Math.min(50, x.amount + 0.5) } : x)))}>+</button>
              </div>
            </div>
            {item.status === 'unknown' ? (
              <button className="body-md pink-text" style={{ textAlign: 'left' }} onClick={() => setPicking(index)}>
                {item.reason === 'unit' ? 'Unit not known — pick the food again' : 'Not in food table — pick a food'}
              </button>
            ) : item.nutrients ? (
              <div className="row gap-sm">
                <span className="label-caps muted grow">{int(item.grams ?? 0)} g · {int(item.nutrients.kcal)} kcal · {fmt(Math.round(item.nutrients.protein * 10) / 10)} g protein</span>
                <button className="link-btn" onClick={() => setPicking(index)}>CHANGE</button>
              </div>
            ) : null}
          </div>
        ))}
        <button className="btn btn-ghost btn-block" onClick={() => setPicking('add')}>
          <Icon name="plus" size={20} /> ADD A FOOD
        </button>
      </div>
    </Sheet>
  );
}

function FoodSearchSheet({ onPick, onClose }: { onPick: (food: FoodSummary) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FoodSummary[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return undefined;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      dietApi
        .searchFoods(q)
        .then((r) => !cancelled && setResults(r))
        .catch(() => !cancelled && setResults([]))
        .finally(() => !cancelled && setLoading(false));
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  return (
    <Sheet title="Pick a food" onClose={onClose}>
      <div className="stack gap-md">
        <label className="search">
          <Icon name="search" size={20} />
          <input type="search" autoFocus placeholder="Search foods" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search foods" id="food-search" />
          {loading ? <Spinner small /> : null}
        </label>
        {results.length > 0 ? (
          <div className="menu-list">
            {results.map((food) => (
              <button key={food.id} onClick={() => onPick(food)}>
                <span className="stack" style={{ gap: 0 }}>
                  <span>{food.name}</span>
                  {food.defaultServing ? <span className="label-caps outline-text">per {food.defaultServing}</span> : null}
                </span>
              </button>
            ))}
          </div>
        ) : query.trim().length >= 2 && !loading ? (
          <span className="body-md muted">No foods match “{query.trim()}”.</span>
        ) : (
          <span className="body-md muted">Type at least two letters.</span>
        )}
      </div>
    </Sheet>
  );
}
