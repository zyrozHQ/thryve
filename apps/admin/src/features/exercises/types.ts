import type { BodyPartCategory, MissingMedia } from '@shared-types';

export type { AdminExercise, MissingMediaCounts } from '@shared-types';

/** The browser's filters — the list and the counts always share them. */
export interface ExerciseFilters {
  search: string;
  bodyPart: BodyPartCategory | '';
  includeHidden: boolean;
}

export type MissingFilter = MissingMedia | 'all';

/** Story 13-03 — the editable fields; an empty URL or list clears it. */
export interface ExerciseUpdate {
  name?: string;
  bodyParts?: string[];
  equipments?: string[];
  exerciseType?: string;
  targetMuscles?: string[];
  synergistMuscles?: string[];
  imageUrl?: string;
  videoUrl?: string;
}

