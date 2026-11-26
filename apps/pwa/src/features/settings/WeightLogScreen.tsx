import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { AppHeader, Spinner, Switch, useToast } from '@/components/ui';
import { weightApi } from '@/core/api/endpoints';
import { capitalized, DAY_INFO, historyLabel, longLabel, parseYmd, todayYmd } from '@/core/dates';
import { oneDecimal } from '@/core/format';
import { pushPreferences, updatePushPreferences } from '@/core/push';

/** Today's weight (and optional waist), the weigh-in reminder, and history. */
export function WeightLogScreen() {
  const queryClient = useQueryClient();
  const logs = useQuery({ queryKey: ['weight-logs', 'all'], queryFn: () => weightApi.list() });
  const goal = useQuery({ queryKey: ['goal'], queryFn: weightApi.goal });
  const today = todayYmd();
  const todayEntry = logs.data?.find((l) => l.date === today);
  const history = [...(logs.data ?? [])].filter((l) => l.date !== today).sort((a, b) => b.date.localeCompare(a.date));

  const [editing, setEditing] = useState(false);
  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [weighIn, setWeighIn] = useState<boolean | null>(null);
  const [toast, showToast] = useToast();
  const showsField = !todayEntry || editing;

  useEffect(() => {
    void pushPreferences().then((p) => setWeighIn(p ? p.weighInReminders : null)).catch(() => setWeighIn(null));
  }, []);

  const startEditing = () => {
    setWeight(todayEntry ? oneDecimal(todayEntry.weightKg) : '');
    setWaist(todayEntry?.waistCm ? oneDecimal(todayEntry.waistCm) : '');
    setEditing(true);
  };

  const save = async () => {
    const kg = parseFloat(weight.replace(',', '.'));
    const cm = waist.trim() ? parseFloat(waist.replace(',', '.')) : undefined;
    if (!Number.isFinite(kg) || kg < 20 || kg > 400) {
      setError('Enter a weight between 20 and 400 kg.');
      return;
    }
    if (cm !== undefined && (!Number.isFinite(cm) || cm < 40 || cm > 250)) {
      setError('Enter a waist between 40 and 250 cm, or leave it empty.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await weightApi.logToday(kg, cm);
      setEditing(false);
      await queryClient.invalidateQueries({ queryKey: ['weight-logs'] });
      void queryClient.invalidateQueries({ queryKey: ['goal'] });
    } catch {
      setError("Couldn't save your weight. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const toggleWeighIn = async (on: boolean) => {
    if (weighIn === null) {
      showToast('Turn on notifications in Settings › Notifications first.');
      return;
    }
    const saved = await updatePushPreferences({ weighInReminders: on }).catch(() => null);
    if (saved) setWeighIn(saved.weighInReminders);
  };

  return (
    <main className="screen">
      <AppHeader back title="WEIGHT LOG" />
      <div className="pad stack gap-lg" style={{ paddingTop: 'var(--md)' }}>
        <section className="card-container stack gap-sm">
          <div className="row">
            <span className="label-caps muted grow">TODAY</span>
            <span className="label-caps outline-text">{longLabel(new Date())}</span>
          </div>
          {logs.isLoading ? (
            <Spinner />
          ) : showsField ? (
            <form className="stack gap-sm" onSubmit={(e) => { e.preventDefault(); void save(); }}>
              <label className="row gap-xs" style={{ alignItems: 'baseline' }}>
                <input className="display-lg tabular" inputMode="decimal" placeholder="0.0" value={weight} onChange={(e) => setWeight(e.target.value)} aria-label="Weight in kilograms" id="weight-kg" style={{ width: '100%', minWidth: 0, background: 'none', border: 0, outline: 'none', color: 'var(--primary)' }} />
                <span className="headline-md muted">kg</span>
              </label>
              <label className="row gap-xs" style={{ alignItems: 'baseline' }}>
                <input className="body-lg" inputMode="decimal" placeholder="Waist (optional)" value={waist} onChange={(e) => setWaist(e.target.value)} aria-label="Waist in centimetres" id="waist-cm" style={{ flex: 1, minWidth: 0, background: 'none', border: 0, outline: 'none' }} />
                <span className="label-caps muted">cm waist</span>
              </label>
              <div className="row gap-sm">
                {editing ? <button type="button" className="btn btn-ghost grow" onClick={() => setEditing(false)}>CANCEL</button> : null}
                <button type="submit" className="btn btn-primary grow" style={{ minHeight: 44 }} disabled={saving}>
                  {saving ? <Spinner dark /> : editing ? 'SAVE' : 'LOG'}
                </button>
              </div>
            </form>
          ) : todayEntry ? (
            <div className="row gap-sm" style={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
              <span className="display-lg primary-text tabular">{oneDecimal(todayEntry.weightKg)}</span>
              <span className="headline-md muted">kg</span>
              {todayEntry.waistCm ? <span className="body-md muted">· {oneDecimal(todayEntry.waistCm)} cm waist</span> : null}
              <span className="spacer" />
              <button className="pill pill-outline" style={{ minHeight: 36, padding: '0 var(--md)' }} onClick={startEditing}>EDIT</button>
            </div>
          ) : null}
          {error ? <span className="body-md error-text">{error}</span> : null}
        </section>

        {goal.data ? (
          <section className="card-container row gap-md">
            <div className="stack grow" style={{ gap: 2 }}>
              <span className="label-caps">WEIGH-IN REMINDER</span>
              <span className="body-md muted">06:30 on your goal's weigh-in day ({capitalized(DAY_INFO[goal.data.weighInDay].full)})</span>
            </div>
            <Switch label="Weigh-in reminder" checked={weighIn ?? false} onChange={(on) => void toggleWeighIn(on)} />
          </section>
        ) : null}

        <section className="stack gap-sm">
          <span className="section-label">HISTORY</span>
          {history.length === 0 ? (
            <span className="body-md muted">{logs.isLoading ? 'Loading…' : 'No past entries yet.'}</span>
          ) : (
            history.map((entry) => {
              const date = parseYmd(entry.date);
              return (
                <div key={entry.date} className="card-container row">
                  <span className="body-md grow">{date ? historyLabel(date) : entry.date}</span>
                  <span className="body-lg tabular">{oneDecimal(entry.weightKg)} kg</span>
                </div>
              );
            })
          )}
        </section>
      </div>
      {toast}
    </main>
  );
}
