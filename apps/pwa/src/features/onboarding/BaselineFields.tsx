import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import { CM_PER_INCH, deltaText, KG_PER_LB, weightGoalProtocol } from '@/core/domain';

export interface Baseline {
  currentWeightKg: number;
  targetWeightKg: number;
  heightCm: number;
  bodyFatPercent: number;
}

export const DEFAULT_BASELINE: Baseline = { currentWeightKg: 78.5, targetWeightKg: 74, heightCm: 183, bodyFatPercent: 16 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Current / target weight sliders, height, body fat — the iPhone's
 * PhysicalBaselineFieldsView, with the KG/CM ↔ LBS/IN toggle. */
export function BaselineFields({ value, onChange, metric, onMetricChange }: { value: Baseline; onChange: (v: Baseline) => void; metric: boolean; onMetricChange: (m: boolean) => void }) {
  const toShownWeight = (kg: number) => (metric ? kg : kg / KG_PER_LB);
  const fromShownWeight = (shown: number) => (metric ? shown : shown * KG_PER_LB);
  const weightRange: [number, number] = metric ? [45, 160] : [45 / KG_PER_LB, 160 / KG_PER_LB];
  const heightRange: [number, number] = metric ? [120, 230] : [120 / CM_PER_INCH, 230 / CM_PER_INCH];
  const shownHeight = metric ? value.heightCm : value.heightCm / CM_PER_INCH;
  const weightUnit = metric ? 'KG' : 'LBS';
  const protocol = weightGoalProtocol(value.currentWeightKg, value.targetWeightKg);

  const setWeight = (field: 'currentWeightKg' | 'targetWeightKg', shown: number) =>
    onChange({ ...value, [field]: fromShownWeight(clamp(shown, weightRange[0], weightRange[1])) });

  return (
    <div className="stack gap-md">
      <div className="row" style={{ justifyContent: 'center' }}>
        <div className="row" style={{ background: 'var(--surface-container)', borderRadius: 999, padding: 3 }}>
          {[
            ['KG / CM', true],
            ['LBS / IN', false],
          ].map(([label, isMetric]) => (
            <button
              key={String(label)}
              className="label-caps"
              onClick={() => onMetricChange(isMetric as boolean)}
              style={{ padding: '8px 14px', borderRadius: 999, background: metric === isMetric ? 'var(--primary)' : 'transparent', color: metric === isMetric ? 'var(--on-primary)' : 'var(--on-surface-variant)' }}
            >
              {label as string}
            </button>
          ))}
        </div>
      </div>

      <WeightCard
        title="CURRENT WEIGHT"
        caption="STARTING WEIGHT"
        value={toShownWeight(value.currentWeightKg)}
        unit={weightUnit}
        color="var(--primary)"
        range={weightRange}
        onChange={(v) => setWeight('currentWeightKg', v)}
      />
      <WeightCard
        title="TARGET GOAL WEIGHT"
        caption={protocol}
        value={toShownWeight(value.targetWeightKg)}
        unit={weightUnit}
        color="var(--volt)"
        range={weightRange}
        onChange={(v) => setWeight('targetWeightKg', v)}
        footer={
          <span className="row gap-xs label-caps volt-text">
            <Icon name={protocol === 'CUT PROTOCOL' ? 'arrowDownRight' : protocol === 'BULK PROTOCOL' ? 'arrowUpRight' : 'arrowRight'} size={16} />
            {deltaText(value.currentWeightKg, value.targetWeightKg, metric)}
          </span>
        }
      />
      <div className="row gap-md" style={{ alignItems: 'stretch' }}>
        <SmallMetric
          icon="arrowUpRight"
          title="HEIGHT"
          value={shownHeight.toFixed(0)}
          unit={metric ? 'CM' : 'IN'}
          tint="var(--primary)"
          onDecrement={() => onChange({ ...value, heightCm: (metric ? 1 : CM_PER_INCH) * clamp(shownHeight - 1, heightRange[0], heightRange[1]) })}
          onIncrement={() => onChange({ ...value, heightCm: (metric ? 1 : CM_PER_INCH) * clamp(shownHeight + 1, heightRange[0], heightRange[1]) })}
          step="1"
        />
        <SmallMetric
          icon="drop"
          title="EST. BODY FAT"
          value={String(value.bodyFatPercent)}
          unit="%"
          tint="var(--pink)"
          onDecrement={() => onChange({ ...value, bodyFatPercent: clamp(value.bodyFatPercent - 1, 4, 45) })}
          onIncrement={() => onChange({ ...value, bodyFatPercent: clamp(value.bodyFatPercent + 1, 4, 45) })}
          step="1"
        />
      </div>
    </div>
  );
}

function WeightCard({ title, caption, value, unit, color, range, onChange, footer }: { title: string; caption: string; value: number; unit: string; color: string; range: [number, number]; onChange: (v: number) => void; footer?: ReactNode }) {
  return (
    <section className="card stack gap-md inner-stroke" style={{ background: 'var(--card-active)' }}>
      <div className="row">
        <span className="label-caps muted grow">{title}</span>
        <span className="label-caps outline-text">{caption}</span>
      </div>
      <div className="row gap-sm" style={{ alignItems: 'baseline' }}>
        <span className="display-lg tabular" style={{ color, fontSize: 64, lineHeight: '60px' }}>{value.toFixed(1)}</span>
        <span className="headline-md muted">{unit}</span>
      </div>
      <div className="row gap-sm">
        <button className="btn btn-ghost" style={{ minHeight: 44, minWidth: 64, fontSize: 18 }} onClick={() => onChange(Math.round((value - 0.5) * 2) / 2)} aria-label={`${title} minus 0.5`}>- 0.5</button>
        <input
          className="grow"
          type="range"
          min={range[0]}
          max={range[1]}
          step={0.5}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          aria-label={title}
          style={{ accentColor: color }}
        />
        <button className="btn btn-ghost" style={{ minHeight: 44, minWidth: 64, fontSize: 18 }} onClick={() => onChange(Math.round((value + 0.5) * 2) / 2)} aria-label={`${title} plus 0.5`}>+ 0.5</button>
      </div>
      {footer}
    </section>
  );
}

function SmallMetric({ icon, title, value, unit, tint, onDecrement, onIncrement, step }: { icon: IconName; title: string; value: string; unit: string; tint: string; onDecrement: () => void; onIncrement: () => void; step: string }) {
  return (
    <section className="card stack gap-sm grow inner-stroke" style={{ background: 'var(--card-active)' }}>
      <span className="row gap-xs label-caps muted">
        <Icon name={icon} size={14} /> {title}
      </span>
      <span className="row gap-xs" style={{ alignItems: 'baseline' }}>
        <span className="stat-value tabular">{value}</span>
        <span className="label-caps" style={{ color: tint }}>{unit}</span>
      </span>
      <div className="row gap-xs">
        <button className="btn btn-ghost grow" style={{ minHeight: 40, fontSize: 18 }} onClick={onDecrement} aria-label={`${title} minus ${step}`}>−</button>
        <button className="btn btn-ghost grow" style={{ minHeight: 40, fontSize: 18 }} onClick={onIncrement} aria-label={`${title} plus ${step}`}>+</button>
      </div>
    </section>
  );
}
