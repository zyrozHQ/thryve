import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsOptional, IsPositive, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';

/**
 * All three fields optional (a `PATCH`, not a full replace) — the Planner
 * card's inline editor (Story 05-03) may send just the field(s) the user
 * actually changed. `weight` allows a decimal (e.g. 62.5 kg); `sets`/`reps`
 * are always whole numbers. There's no way to clear `weight` back to the
 * placeholder `null` — only ever replacing it with a real value, matching
 * `docs/spec/spec.md#04`'s "replaces the placeholder values with the real
 * plan" framing (never described as re-clearable).
 */
/** Story 19-04 — intervals within a timed entry. */
export class CardioIntervalsDto {
  @IsInt()
  @Min(1)
  @Max(50)
  rounds!: number;

  @IsNumber()
  @IsPositive()
  @Max(60)
  workMinutes!: number;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  workNote?: string;

  @IsNumber()
  @Min(0)
  @Max(60)
  restMinutes!: number;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  restNote?: string;
}

/** Story 19-04 — a timed cardio entry: minutes, speed, incline, zone, intervals. */
export class CardioDto {
  @IsNumber()
  @Min(1)
  @Max(300)
  minutes!: number;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(30)
  speedKmh?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(30)
  inclinePct?: number;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  zone?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => CardioIntervalsDto)
  intervals?: CardioIntervalsDto;
}

export class UpdatePlannerExerciseDto {
  @IsOptional()
  @IsInt()
  @IsPositive()
  sets?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  reps?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  weight?: number;

  /** Story 19-04 — makes the entry timed; `null` turns it back into sets. */
  @IsOptional()
  @ValidateNested()
  @Type(() => CardioDto)
  cardio?: CardioDto | null;
}

export type PlannerEntryUpdate = Pick<UpdatePlannerExerciseDto, 'sets' | 'reps' | 'weight' | 'cardio'>;

/** Story 19-04 — the stored shape: only the fields given (no undefined/null keys). */
export function cleanCardio(cardio: CardioDto | null | undefined): CardioDto | null {
  if (!cardio) return null;
  const out: CardioDto = { minutes: cardio.minutes };
  if (cardio.speedKmh != null) out.speedKmh = cardio.speedKmh;
  if (cardio.inclinePct != null) out.inclinePct = cardio.inclinePct;
  if (cardio.zone?.trim()) out.zone = cardio.zone.trim();
  if (cardio.intervals) {
    const i = cardio.intervals;
    out.intervals = { rounds: i.rounds, workMinutes: i.workMinutes, restMinutes: i.restMinutes };
    if (i.workNote?.trim()) out.intervals.workNote = i.workNote.trim();
    if (i.restNote?.trim()) out.intervals.restNote = i.restNote.trim();
  }
  return out;
}

/** "40 min · 5.5 km/h · 6% incline · Zone 2" / "6 × (1 min hard / 2 min easy) · 25 min". */
export function cardioSummary(c: CardioDto): string {
  const n = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 10) / 10));
  const parts: string[] = [];
  if (c.intervals) {
    const i = c.intervals;
    parts.push(`${i.rounds} × (${n(i.workMinutes)} min${i.workNote ? ` ${i.workNote}` : ''} / ${n(i.restMinutes)} min${i.restNote ? ` ${i.restNote}` : ''})`);
  }
  parts.push(`${n(c.minutes)} min`);
  if (c.speedKmh != null) parts.push(`${n(c.speedKmh)} km/h`);
  if (c.inclinePct != null) parts.push(`${n(c.inclinePct)}% incline`);
  if (c.zone) parts.push(c.zone);
  return parts.join(' · ');
}
