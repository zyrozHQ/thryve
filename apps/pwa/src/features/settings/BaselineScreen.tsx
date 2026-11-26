import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { AppHeader, Spinner } from '@/components/ui';
import { profileApi } from '@/core/api/endpoints';
import { BaselineFields, DEFAULT_BASELINE, type Baseline } from '@/features/onboarding/BaselineFields';

/** Settings › Physical Baseline: the onboarding fields, prefilled, with Save. */
export function BaselineScreen() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['profile'], queryFn: profileApi.get, retry: false });
  const [value, setValue] = useState<Baseline | null>(null);
  const [metric, setMetric] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (value) return;
    if (profile.data) {
      setValue({ currentWeightKg: profile.data.currentWeightKg, targetWeightKg: profile.data.goalWeightKg, heightCm: profile.data.heightCm, bodyFatPercent: Math.round(profile.data.bodyFatPercent) });
    } else if (profile.isError) {
      setValue(DEFAULT_BASELINE);
    }
  }, [profile.data, profile.isError, value]);

  const save = async () => {
    if (!value) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await profileApi.setBaseline({ currentWeightKg: value.currentWeightKg, goalWeightKg: value.targetWeightKg, heightCm: value.heightCm, bodyFatPercent: value.bodyFatPercent });
      queryClient.setQueryData(['profile'], updated);
      navigate(-1);
    } catch {
      setError('Failed to save your baseline. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="screen">
      <AppHeader back />
      <div className="pad stack gap-lg" style={{ paddingTop: 'var(--md)' }}>
        <h1 className="headline-lg" style={{ margin: 0 }}>PHYSICAL BASELINE</h1>
        {!value ? (
          <div className="skeleton" style={{ height: 420 }} />
        ) : (
          <>
            <BaselineFields value={value} onChange={setValue} metric={metric} onMetricChange={setMetric} />
            {error ? <p className="body-md error-text" style={{ margin: 0 }}>{error}</p> : null}
            <button className="btn btn-primary btn-block" onClick={() => void save()} disabled={saving}>
              {saving ? <Spinner dark /> : 'SAVE'}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
