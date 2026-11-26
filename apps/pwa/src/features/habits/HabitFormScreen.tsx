import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { HABIT_ICON_NAME, Icon } from '@/components/Icon';
import { AppHeader, ConfirmDialog, Segmented, Spinner, Switch } from '@/components/ui';
import { habitsApi } from '@/core/api/endpoints';
import { DAYS, type DayOfWeek, type Habit, type HabitGroup, type HabitIcon, type HabitRepeat } from '@/core/api/types';
import { DAY_INFO, todayYmd } from '@/core/dates';
import { HABIT_GROUPS, HABIT_ICONS, REMIND_BEFORE_OPTIONS, remindBeforeLabel } from '@/core/domain';
import { pushStatus, type PushStatus } from '@/core/push';

interface Draft {
  name: string;
  note: string;
  group: HabitGroup;
  icon: HabitIcon;
  repeat: HabitRepeat;
  selectedDays: DayOfWeek[];
  date: string;
  timeOfDay: string;
  remindersEnabled: boolean;
  remindBeforeMinutes: number;
}

const NEW_DRAFT: Draft = {
  name: '',
  note: '',
  group: 'daily',
  icon: 'waterDrop',
  repeat: 'daily',
  selectedDays: [],
  date: todayYmd(),
  timeOfDay: '07:00',
  remindersEnabled: false,
  remindBeforeMinutes: 10,
};

function draftFrom(habit: Habit): Draft {
  return {
    name: habit.name,
    note: habit.note ?? '',
    group: habit.group ?? 'daily',
    icon: habit.icon,
    repeat: habit.repeat,
    selectedDays: habit.selectedDays ?? [],
    date: habit.date ?? todayYmd(),
    timeOfDay: habit.timeOfDay,
    remindersEnabled: habit.remindersEnabled,
    remindBeforeMinutes: habit.remindBeforeMinutes,
  };
}

/** New / edit habit — the iPhone's HabitFormView, field for field. */
export function HabitFormScreen() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const existing = useQuery({ queryKey: ['habit', id], queryFn: () => habitsApi.get(id as string), enabled: isEdit });
  const [draft, setDraft] = useState<Draft>(NEW_DRAFT);
  const [loaded, setLoaded] = useState(!isEdit);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [push, setPush] = useState<PushStatus | null>(null);

  useEffect(() => {
    if (existing.data && !loaded) {
      setDraft(draftFrom(existing.data));
      setLoaded(true);
    }
  }, [existing.data, loaded]);

  useEffect(() => {
    void pushStatus().then(setPush).catch(() => setPush('unsupported'));
  }, []);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const canSave = draft.name.trim().length > 0 && (draft.repeat !== 'specificDays' || draft.selectedDays.length > 0);
  const earliest = existing.data?.repeat === 'once' && existing.data.date && existing.data.date < todayYmd() ? existing.data.date : todayYmd();
  const canMakeRecurring = existing.data?.repeat === 'once' && draft.repeat === 'once';

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    setSaveError(null);
    const body = {
      name: draft.name.trim(),
      icon: draft.icon,
      repeat: draft.repeat,
      selectedDays: draft.repeat === 'specificDays' ? DAYS.filter((d) => draft.selectedDays.includes(d)) : undefined,
      date: draft.repeat === 'once' ? draft.date : undefined,
      timeOfDay: draft.timeOfDay,
      remindersEnabled: draft.remindersEnabled,
      remindBeforeMinutes: draft.remindBeforeMinutes,
      note: draft.note.trim() || null,
      group: draft.group,
    };
    try {
      if (isEdit) await habitsApi.update(id as string, body);
      else await habitsApi.create(body);
      await queryClient.invalidateQueries({ queryKey: ['habits'] });
      void queryClient.invalidateQueries({ queryKey: ['habits-due'] });
      void queryClient.invalidateQueries({ queryKey: ['habit', id] });
      navigate(-1);
    } catch {
      setSaveError(isEdit ? "Couldn't save your changes. Try again." : "Couldn't create the habit. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setConfirmDelete(false);
    setDeleting(true);
    setDeleteError(null);
    try {
      await habitsApi.remove(id as string);
      await queryClient.invalidateQueries({ queryKey: ['habits'] });
      void queryClient.invalidateQueries({ queryKey: ['habits-due'] });
      navigate('/habits', { replace: true });
    } catch {
      setDeleteError("Couldn't delete the habit. Try again.");
    } finally {
      setDeleting(false);
    }
  };

  const pushOff = push !== null && push !== 'subscribed';

  return (
    <main className="screen">
      <AppHeader back title={isEdit ? 'EDIT HABIT' : 'NEW HABIT'} />
      {!loaded ? (
        <div className="pad"><div className="skeleton" style={{ height: 400 }} /></div>
      ) : (
        <div className="pad stack gap-lg" style={{ paddingTop: 'var(--md)' }}>
          <label className="stack gap-sm">
            <span className="section-label">HABIT NAME</span>
            <input className="field" value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Drink Water" maxLength={100} id="habit-name" />
          </label>

          <div className="stack gap-sm">
            <label className="stack gap-sm">
              <span className="section-label">NOTE</span>
              <input className="field" value={draft.note} onChange={(e) => set('note', e.target.value)} placeholder="e.g. 3.5 L, with lunch" maxLength={60} id="habit-note" />
            </label>
            <span className="section-label">GROUP</span>
            <Segmented label="Group" value={draft.group} onChange={(g) => set('group', g)} options={HABIT_GROUPS.map((g) => ({ value: g.id, label: g.title }))} />
          </div>

          <div className="stack gap-sm">
            <span className="section-label">ICON</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--sm)' }} role="radiogroup" aria-label="Icon">
              {HABIT_ICONS.map((icon) => {
                const selected = draft.icon === icon.id;
                return (
                  <button
                    key={icon.id}
                    role="radio"
                    aria-checked={selected}
                    onClick={() => set('icon', icon.id)}
                    className="stack center gap-xs"
                    style={{ padding: 'var(--md) var(--xs)', borderRadius: 'var(--radius)', background: selected ? 'var(--primary)' : 'var(--surface-container)', color: selected ? 'var(--on-primary)' : 'var(--on-surface)' }}
                  >
                    <Icon name={HABIT_ICON_NAME[icon.id]} size={22} />
                    <span className="label-caps" style={{ fontSize: 11 }}>{icon.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="stack gap-sm">
            <span className="section-label">REPEAT</span>
            <Segmented
              label="Repeat"
              value={draft.repeat}
              onChange={(r) => set('repeat', r)}
              options={[
                { value: 'daily', label: 'Daily' },
                { value: 'specificDays', label: 'Specific Days' },
                { value: 'once', label: 'One time' },
              ]}
            />
            {draft.repeat === 'specificDays' ? (
              <div className="row gap-xs" style={{ flexWrap: 'wrap' }}>
                {DAYS.map((d) => {
                  const on = draft.selectedDays.includes(d);
                  return (
                    <button
                      key={d}
                      aria-pressed={on}
                      aria-label={DAY_INFO[d].full}
                      onClick={() => set('selectedDays', on ? draft.selectedDays.filter((x) => x !== d) : [...draft.selectedDays, d])}
                      className="label-caps"
                      style={{ width: 40, height: 40, borderRadius: '50%', background: on ? 'var(--primary)' : 'var(--surface-container)', color: on ? 'var(--on-primary)' : 'var(--on-surface)' }}
                    >
                      {DAY_INFO[d].short}
                    </button>
                  );
                })}
              </div>
            ) : null}
            {draft.repeat === 'once' ? (
              <label className="row gap-md">
                <span className="body-md grow">Date</span>
                <input className="field" style={{ width: 'auto' }} type="date" min={earliest} value={draft.date} onChange={(e) => set('date', e.target.value)} id="habit-date" />
              </label>
            ) : null}
            {canMakeRecurring ? (
              <button className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={() => set('repeat', 'daily')}>
                <Icon name="repeat" size={16} /> MAKE IT RECURRING
              </button>
            ) : null}
          </div>

          <label className="stack gap-sm">
            <span className="section-label">TIME OF DAY</span>
            <input className="field" type="time" value={draft.timeOfDay} onChange={(e) => e.target.value && set('timeOfDay', e.target.value)} style={{ width: 'auto', alignSelf: 'flex-start' }} id="habit-time" />
          </label>

          <div className="stack gap-sm">
            <span className="section-label">REMINDERS</span>
            <div className="row gap-md">
              <span className="body-md grow">Enable Notifications</span>
              <Switch label="Enable notifications" checked={draft.remindersEnabled} onChange={(v) => set('remindersEnabled', v)} />
            </div>
            {draft.remindersEnabled && pushOff ? (
              <p className="body-md pink-text" style={{ margin: 0 }}>
                Notifications are off on this device, so this reminder won't appear here.{' '}
                <Link to="/progress/notifications" className="primary-text" style={{ textDecoration: 'underline' }}>Turn them on</Link>.
              </p>
            ) : null}
            <label className="row gap-md" style={{ opacity: draft.remindersEnabled ? 1 : 0.4 }}>
              <span className="body-md grow">Remind Me Before</span>
              <select className="field" style={{ width: 'auto' }} value={draft.remindBeforeMinutes} disabled={!draft.remindersEnabled} onChange={(e) => set('remindBeforeMinutes', Number(e.target.value))} id="habit-remind-before">
                {REMIND_BEFORE_OPTIONS.map((m) => <option key={m} value={m}>{remindBeforeLabel(m)}</option>)}
              </select>
            </label>
          </div>

          {saveError ? <p className="body-md error-text" style={{ margin: 0 }}>{saveError}</p> : null}
          <button className="btn btn-primary btn-block" disabled={!canSave || saving} onClick={() => void save()}>
            {saving ? <Spinner dark /> : 'SAVE CHANGES'}
          </button>
          {isEdit ? (
            <div className="stack gap-sm">
              {deleteError ? <p className="body-md error-text" style={{ margin: 0 }}>{deleteError}</p> : null}
              <button className="btn btn-danger btn-block" disabled={deleting} onClick={() => setConfirmDelete(true)}>
                {deleting ? <Spinner /> : 'DELETE HABIT'}
              </button>
            </div>
          ) : null}
        </div>
      )}
      {confirmDelete ? (
        <ConfirmDialog
          title="Delete Habit?"
          message={`This permanently deletes "${draft.name}" and all its history. This can't be undone.`}
          confirmLabel="Delete"
          destructive
          onConfirm={() => void remove()}
          onCancel={() => setConfirmDelete(false)}
        />
      ) : null}
    </main>
  );
}
