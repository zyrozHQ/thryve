import { DayOfWeek, HabitDocument, HabitIcon, HabitRepeat } from '../schemas/habit.schema';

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
  timeOfDay!: string;
  remindersEnabled!: boolean;
  remindBeforeMinutes!: number;
  // Stubbed at 0 — real per-day streak calculation is Epic 04's job
  // (docs/spec/spec.md#07); Story 03-04's own Technical Notes explicitly
  // allow shipping with this always 0 until then.
  streak!: number;
  // Only ever set by `HabitsService.findDue` — "done" is meaningless
  // without a specific date, so every other endpoint (create/list/get/
  // update) leaves this genuinely absent rather than `false`.
  isDone?: boolean;

  static from(doc: HabitDocument): HabitResponseDto {
    const dto = new HabitResponseDto();
    dto.id = doc._id.toString();
    dto.name = doc.name;
    dto.icon = doc.icon;
    dto.repeat = doc.repeat;
    dto.timeOfDay = doc.timeOfDay;
    dto.remindersEnabled = doc.remindersEnabled;
    dto.remindBeforeMinutes = doc.remindBeforeMinutes;
    dto.streak = 0;
    if (doc.selectedDays?.length) dto.selectedDays = doc.selectedDays;
    return dto;
  }
}
