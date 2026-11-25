import { useState } from 'react';
import { DAYS, GROUPS, ICONS, REMIND_BEFORE, type DayKey, type Habit, type HabitInput } from './types';

const input = 'rounded-md border border-zinc-300 px-2 py-1 text-sm';

export function blankHabit(): HabitInput {
  return { name: '', icon: 'waterDrop', repeat: 'daily', timeOfDay: '09:00', remindersEnabled: false, remindBeforeMinutes: 10, note: '', group: 'daily' };
}

export function habitToInput(h: Habit): HabitInput {
  return {
    name: h.name,
    icon: h.icon,
    repeat: h.repeat,
    selectedDays: h.selectedDays,
    date: h.date,
    timeOfDay: h.timeOfDay,
    remindersEnabled: h.remindersEnabled,
    remindBeforeMinutes: h.remindBeforeMinutes,
    note: h.note ?? '',
    group: h.group ?? 'daily',
    healthLink: h.healthLink,
  };
}

/** What the API takes: days only for Specific Days, a date only for One time. */
function toPayload(form: HabitInput): HabitInput {
  const out: HabitInput = {
    name: form.name.trim(),
    icon: form.icon,
    repeat: form.repeat,
    timeOfDay: form.timeOfDay.trim(),
    remindersEnabled: form.remindersEnabled,
    remindBeforeMinutes: form.remindBeforeMinutes,
    note: form.note.trim(),
    group: form.group,
  };
  if (form.repeat === 'specificDays') out.selectedDays = DAYS.map((d) => d.key).filter((d) => form.selectedDays?.includes(d));
  if (form.repeat === 'once') out.date = form.date;
  // Story 19-06 — sent when set; null only to remove an existing link.
  if (form.healthLink) out.healthLink = form.healthLink;
  else if (form.healthLink === null) out.healthLink = null;
  return out;
}

/** Story 19-02 — every field the iPhone form has, plus note and group. */
export function HabitForm({ initial, title, saving, onSave, onCancel }: { initial: HabitInput; title: string; saving: boolean; onSave: (input: HabitInput) => void; onCancel: () => void }) {
  const [form, setForm] = useState<HabitInput>(initial);
  const set = (patch: Partial<HabitInput>) => setForm({ ...form, ...patch });
  const toggleDay = (day: DayKey) => {
    const days = new Set(form.selectedDays ?? []);
    if (days.has(day)) days.delete(day);
    else days.add(day);
    set({ selectedDays: [...days] });
  };
  const valid =
    form.name.trim() !== '' &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(form.timeOfDay.trim()) &&
    (form.repeat !== 'specificDays' || (form.selectedDays?.length ?? 0) > 0) &&
    (form.repeat !== 'once' || /^\d{4}-\d{2}-\d{2}$/.test(form.date ?? ''));

  return (
    <section aria-label={title} className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4">
      <h2 className="mb-2 font-semibold">{title}</h2>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <label className="flex flex-col text-xs">
          Name
          <input aria-label="Name" className={input} value={form.name} onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label className="flex flex-col text-xs">
          Note
          <input aria-label="Note" className={input} placeholder="3.5 L, with lunch" maxLength={60} value={form.note} onChange={(e) => set({ note: e.target.value })} />
        </label>
        <label className="flex flex-col text-xs">
          Group
          <select aria-label="Group" className={input} value={form.group} onChange={(e) => set({ group: e.target.value as HabitInput['group'] })}>
            {GROUPS.map((g) => (
              <option key={g.key} value={g.key}>
                {g.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-xs">
          Icon
          <select aria-label="Icon" className={input} value={form.icon} onChange={(e) => set({ icon: e.target.value })}>
            {ICONS.map((i) => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-xs">
          Repeat
          <select aria-label="Repeat" className={input} value={form.repeat} onChange={(e) => set({ repeat: e.target.value as HabitInput['repeat'] })}>
            <option value="daily">Daily</option>
            <option value="specificDays">Specific days</option>
            <option value="once">One time</option>
          </select>
        </label>
        {form.repeat === 'once' && (
          <label className="flex flex-col text-xs">
            Date
            <input aria-label="Date" type="date" className={input} value={form.date ?? ''} onChange={(e) => set({ date: e.target.value })} />
          </label>
        )}
        <label className="flex flex-col text-xs">
          Time
          <input aria-label="Time" className={input} placeholder="HH:mm" value={form.timeOfDay} onChange={(e) => set({ timeOfDay: e.target.value })} />
        </label>
        <div className="flex items-end gap-2 text-sm">
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={form.remindersEnabled} onChange={(e) => set({ remindersEnabled: e.target.checked })} />
            Reminders
          </label>
          <select aria-label="Remind before" className={input} disabled={!form.remindersEnabled} value={form.remindBeforeMinutes} onChange={(e) => set({ remindBeforeMinutes: Number(e.target.value) })}>
            {REMIND_BEFORE.map((m) => (
              <option key={m} value={m}>
                {m} min before
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2 text-sm">
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={!!form.healthLink}
            onChange={(e) => set({ healthLink: e.target.checked ? { metric: 'steps', target: 10000 } : initial.healthLink ? null : undefined })}
          />
          Tick from Apple Health steps
        </label>
        {form.healthLink && (
          <input
            aria-label="Steps target"
            type="number"
            min={100}
            className={`${input} w-28`}
            value={form.healthLink.target}
            onChange={(e) => set({ healthLink: { metric: 'steps', target: Number(e.target.value) } })}
          />
        )}
      </div>
      {form.repeat === 'specificDays' && (
        <div className="mt-2 flex gap-3 text-sm">
          {DAYS.map((d) => (
            <label key={d.key} className="flex items-center gap-1">
              <input type="checkbox" checked={form.selectedDays?.includes(d.key) ?? false} onChange={() => toggleDay(d.key)} />
              {d.label}
            </label>
          ))}
        </div>
      )}
      <div className="mt-3 flex gap-2">
        <button type="button" className="rounded-md bg-zinc-900 px-3 py-1 text-sm text-white disabled:opacity-50" disabled={saving || !valid} onClick={() => onSave(toPayload(form))}>
          Save habit
        </button>
        <button type="button" className="rounded-md border border-zinc-300 px-3 py-1 text-sm" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}
