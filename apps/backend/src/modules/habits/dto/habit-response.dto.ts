import { DayOfWeek, HabitDocument, HabitGroup, HabitIcon, HabitRepeat } from '../schemas/habit.schema';

/**
 * `selectedDays` is only assigned when present on the document — an
 * omitted property serializes as absent from the JSON response entirely
 * (never `null`/`[]`), same "genuinely absent" convention as
 * `ExerciseResponseDto`'s optional fields.
 */
export class HabitResponseDto {
  id!: string;
  name!: string;
  icon!: HabitIcon;
  repeat!: HabitRepeat;
  selectedDays?: DayOfWeek[];
  /** Story 17-03 — only for one-time habits. */
  date?: string;
  timeOfDay!: string;
  remindersEnabled!: boolean;
  remindBeforeMinutes!: number;
  /** Story 19-01. */
  note!: string | null;
  group!: HabitGroup;
  /** Story 19-06 — absent when not linked. */
  healthLink?: { metric: 'steps'; target: number };
  // Real per-day streak, computed by `HabitStreakService` (Story 04-03) —
  // `from()` requires the caller to supply it explicitly rather than
  // silently defaulting, so every call site has to think about where its
  // value actually comes from.
  streak!: number;
  // Only ever set by `HabitsService.findDue` — "done" is meaningless
  // without a specific date, so every other endpoint (create/list/get/
  // update) leaves this genuinely absent rather than `false`.
  isDone?: boolean;

  static from(doc: HabitDocument, streak: number): HabitResponseDto {
    const dto = new HabitResponseDto();
    dto.id = doc._id.toString();
    dto.name = doc.name;
    dto.icon = doc.icon;
    dto.repeat = doc.repeat;
    dto.timeOfDay = doc.timeOfDay;
    dto.remindersEnabled = doc.remindersEnabled;
    dto.remindBeforeMinutes = doc.remindBeforeMinutes;
    dto.note = doc.note ?? null;
    dto.group = doc.group ?? HabitGroup.Daily;
    if (doc.healthLink) dto.healthLink = { metric: doc.healthLink.metric, target: doc.healthLink.target };
    dto.streak = streak;
    if (doc.selectedDays?.length) dto.selectedDays = doc.selectedDays;
    if (doc.repeat === HabitRepeat.Once && doc.date) dto.date = doc.date;
    return dto;
  }
}
