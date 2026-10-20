import type { BodyPartCategory, EquipmentOption, MissingMedia } from '@shared-types';

export type { AdminExercise, MissingMediaCounts } from '@shared-types';

/** The browser's filters — the list and the counts always share them. */
export interface ExerciseFilters {
  search: string;
  bodyPart: BodyPartCategory | '';
  /** Story 13-08. */
  equipment: EquipmentOption | '';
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
  /** Story 16-04 — an empty list or string clears it. */
  instructions?: string[];
  tips?: string[];
  overview?: string;
}

