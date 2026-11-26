import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { weightApi } from '@/core/api/endpoints';
import { addDays, parseYmd, startOfDay, ymd } from '@/core/dates';
import { goalDaysText, goalStatus, goalTargetLine, type TrendPoint } from '@/core/domain';
import { formatChange, oneDecimal } from '@/core/format';
import { Icon } from './Icon';

const DAY_LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Dashboard weight card: latest weight, change over 7D/30D, goal status, and
 * a chart with the goal's target line dashed under the logged weights. */
export function WeightTrendCard() {
  const navigate = useNavigate();
  const [range, setRange] = useState<7 | 30>(7);
  const today = startOfDay(new Date());
  const from = addDays(today, -(range - 1));

  const logs = useQuery({ queryKey: ['weight-logs', ymd(from)], queryFn: () => weightApi.list(ymd(from)) });
  const goal = useQuery({ queryKey: ['goal'], queryFn: weightApi.goal });

  const points: TrendPoint[] = [...(logs.data ?? [])].sort((a, b) => a.date.localeCompare(b.date)).map((l) => ({ date: l.date, weightKg: l.weightKg }));
  const target = goal.data ? goalTargetLine(goal.data, from, today) : [];
  const latest = points.at(-1)?.weightKg;
  const change = points.length >= 2 ? points[points.length - 1].weightKg - points[0].weightKg : null;
  const status = goalStatus(goal.data ?? null);
  const days = goalDaysText(goal.data ?? null);
  const open = () => navigate('/weight');

  return (
    <section className="card stack gap-md">
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <button className="stack grow" style={{ textAlign: 'left', gap: 2 }} onClick={open}>
          <span className="row gap-xs label-caps muted">
            <Icon name="scale" size={16} /> WEIGHT
          </span>
          {status ? <span className={`label-caps ${goal.data?.progress.onTrack ? 'volt-text' : 'pink-text'}`}>{status.toUpperCase()}</span> : null}
          {days ? <span className="body-md muted">{days}</span> : null}
          {latest != null ? (
            <span className="row gap-sm" style={{ alignItems: 'baseline' }}>
              <span className="stat-value">
                {oneDecimal(latest)}
                <span className="headline-md"> kg</span>
              </span>
              {change != null ? <span className="label-caps muted">{formatChange(change)}</span> : null}
            </span>
          ) : null}
        </button>
        <div className="row" style={{ gap: 2, padding: 2, background: 'var(--surface-high)', borderRadius: 999 }} role="radiogroup" aria-label="Range">
          {([7, 30] as const).map((r) => (
            <button
              key={r}
              role="radio"
              aria-checked={range === r}
              className="label-caps"
              onClick={() => setRange(r)}
              style={{ padding: '4px var(--sm)', borderRadius: 999, background: range === r ? 'var(--primary)' : 'transparent', color: range === r ? 'var(--on-primary)' : 'var(--on-surface-variant)', minHeight: 28 }}
            >
              {r === 7 ? '7D' : '30D'}
            </button>
          ))}
        </div>
      </div>
      <button onClick={open} style={{ textAlign: 'left', width: '100%' }} aria-label="Open the weight log">
        {points.length === 0 ? (
          <span className="row gap-sm muted" style={{ minHeight: 60 }}>
            <Icon name="insights" size={20} />
            <span className="body-md grow">Log your weight to see your trend</span>
            <Icon name="chevronRight" size={20} />
          </span>
        ) : (
          <TrendChart points={points} target={target} from={from} to={today} range={range} />
        )}
      </button>
    </section>
  );
}

function TrendChart({ points, target, from, to, range }: { points: TrendPoint[]; target: TrendPoint[]; from: Date; to: Date; range: 7 | 30 }) {
  const W = 320;
  const H = 160;
  const padL = 6;
  const padR = 40;
  const padT = 10;
  const padB = 22;
  const weights = [...points, ...target].map((p) => p.weightKg);
  const low = Math.min(...weights);
  const high = Math.max(...weights);
  const pad = Math.max((high - low) * 0.2, 1);
  const yMin = low - pad;
  const yMax = high + pad;
  const span = Math.max(to.getTime() - from.getTime(), 1);
  const x = (date: string) => padL + (((parseYmd(date) ?? from).getTime() - from.getTime()) / span) * (W - padL - padR);
  const y = (kg: number) => padT + (1 - (kg - yMin) / (yMax - yMin)) * (H - padT - padB);
  const path = (series: TrendPoint[]) => series.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.weightKg).toFixed(1)}`).join(' ');

  const ticks = [yMin + (yMax - yMin) * 0.15, (yMin + yMax) / 2, yMax - (yMax - yMin) * 0.15];
  const xTicks: Date[] = [];
  for (let d = from; d <= to; d = addDays(d, range === 7 ? 1 : 7)) xTicks.push(d);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label="Weight trend chart" style={{ display: 'block', overflow: 'visible' }}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="rgba(59,73,75,0.5)" strokeWidth={1} />
          <text x={W - padR + 6} y={y(t) + 4} fill="var(--on-surface-variant)" fontSize="11" fontFamily="var(--font-body)">
            {oneDecimal(t)}
          </text>
        </g>
      ))}
      {xTicks.map((d) => (
        <g key={ymd(d)}>
          <line x1={x(ymd(d))} x2={x(ymd(d))} y1={padT} y2={H - padB} stroke="rgba(59,73,75,0.5)" strokeWidth={1} />
          <text x={x(ymd(d))} y={H - 6} fill="var(--on-surface-variant)" fontSize="11" textAnchor="middle" fontFamily="var(--font-body)">
            {range === 7 ? DAY_LETTER[d.getDay()] : `${MONTH[d.getMonth()]} ${d.getDate()}`}
          </text>
        </g>
      ))}
      {target.length > 1 ? <path d={path(target)} fill="none" stroke="var(--outline)" strokeWidth={1.5} strokeDasharray="4 4" /> : null}
      {points.length > 1 ? <path d={path(points)} fill="none" stroke="var(--primary)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" /> : null}
      {points.map((p) => (
        <circle key={p.date} cx={x(p.date)} cy={y(p.weightKg)} r={points.length === 1 ? 4.5 : 3} fill="var(--primary)" />
      ))}
    </svg>
  );
}
