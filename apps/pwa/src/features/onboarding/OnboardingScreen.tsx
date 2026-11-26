import { useState } from 'react';
import { Spinner } from '@/components/ui';
import { profileApi } from '@/core/api/endpoints';
import { BaselineFields, DEFAULT_BASELINE, type Baseline } from './BaselineFields';

/** Onboarding: the physical baseline (the iPhone's step 2, Apple Health,
 * doesn't apply on the web). Skip leaves the profile as it is. */
export function OnboardingScreen({ onFinished }: { onFinished: () => void }) {
  const [value, setValue] = useState<Baseline>(DEFAULT_BASELINE);
  const [metric, setMetric] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await profileApi.setBaseline({ currentWeightKg: value.currentWeightKg, goalWeightKg: value.targetWeightKg, heightCm: value.heightCm, bodyFatPercent: value.bodyFatPercent });
      onFinished();
    } catch {
      setError('Failed to save your baseline. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="screen no-tabbar stack" style={{ paddingTop: 'var(--safe-top)' }}>
      <div className="pad stack center" style={{ padding: 'var(--md) 0', gap: 2 }}>
        <span className="label-caps primary-text">THRYVE HEALTH</span>
        <span className="label-caps muted">FITNESS BASELINE</span>
      </div>
      <div className="pad stack gap-lg">
        <div className="row label-caps outline-text">
          <span className="grow">STAGE 01 // METRIC PROTOCOL</span>
          <span>STEP 01 / 01</span>
        </div>
        <div className="stack gap-sm">
          <h1 className="headline-lg balance" style={{ margin: 0 }}>SET YOUR PHYSICAL BASELINE</h1>
          <p className="body-md muted" style={{ margin: 0 }}>Precision metrics drive tailored protocols. Adjust your parameters below.</p>
        </div>
        <BaselineFields value={value} onChange={setValue} metric={metric} onMetricChange={setMetric} />
        {error ? <p className="body-md error-text" style={{ margin: 0 }}>{error}</p> : null}
        <div className="row gap-md">
          <button className="text-btn" onClick={onFinished} style={{ color: 'var(--on-surface-variant)' }}>Skip</button>
          <button className="btn btn-primary grow" onClick={save} disabled={saving}>
            {saving ? <Spinner dark /> : 'CONTINUE'}
          </button>
        </div>
      </div>
    </main>
  );
}
