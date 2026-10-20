/**
 * The 20 `body_parts` categories (15 original + 5 from Lyfta, Story 16-03) that actually have exercises in the seeded
 * dataset (5 more are defined in the source lookup table but have zero
 * exercises — excluded, per docs/spec/spec.md#09). "All" is a UI-only
 * concept — it means omitting `bodyPart` entirely, not a value sent.
 */
export const BODY_PART_CATEGORIES = [
  'Chest',
  'Back',
  'Shoulders',
  'Upper Arms',
  'Forearms',
  'Biceps',
  'Triceps',
  'Thighs',
  'Quadriceps',
  'Hamstrings',
  'Calves',
  'Hips',
  'Waist',
  'Cardio',
  'Neck',
  // Story 16-03 — added with Lyfta's library.
  'Plyometrics',
  'Weightlifting',
  'Yoga',
  'Full body',
  'Stretching',
] as const;

export type BodyPartCategory = (typeof BODY_PART_CATEGORIES)[number];

/** Story 13-03 — named equipment from `dataset/equipment.json`. (A few seeded
 * exercises carry bare numeric ids the source never named; they can't be
 * picked in the admin.) */
export const EQUIPMENT_OPTIONS = [
  'Barbell',
  'Body weight',
  'Cable',
  'Dumbbell',
  'Leverage machine',
  'Smith machine',
  'Weighted',
  'Assisted',
  'Band',
  'Battling Rope',
  'Bosu ball',
  'Kettlebell',
  'Medicine Ball',
  'Resistance Band',
  'Roll',
  'Rollball',
  'Rope',
  'Stability ball',
  'Stick',
  'Suspension',
  'Vibrate Plate',
  // Story 16-03 — Lyfta names what were bare ids 5, 7, 18, 26 and 28, and adds two more.
  'EZ Barbell',
  'Sled machine',
  'Power Sled',
  'Trap bar',
  'Wheel roller',
  'Olympic barbell',
  'Hammer',
] as const;

export type EquipmentOption = (typeof EQUIPMENT_OPTIONS)[number];

/** Story 13-03 — `dataset/muscles.json`, the same table the dataset uses for
 * both target and synergist muscles. */
export const MUSCLE_OPTIONS = [
  'Adductor Longus',
  'Adductor Magnus',
  'Biceps Brachii',
  'Brachialis',
  'Brachioradialis',
  'Deep Hip External Rotators',
  'Deltoid Anterior',
  'Deltoid Lateral',
  'Deltoid Posterior',
  'Erector Spinae',
  'Gastrocnemius',
  'Gluteus Maximus',
  'Gluteus Medius',
  'Gluteus Minimus',
  'Gracilis',
  'Hamstrings',
  'Iliopsoas',
  'Infraspinatus',
  'Latissimus Dorsi',
  'Levator Scapulae',
  'Obliques',
  'Pectineous',
  'Pectoralis Major Clavicular Head',
  'Pectoralis Major Sternal Head',
  'Popliteus',
  'Quadriceps',
  'Rectus Abdominis',
  'Sartorius',
  'Serratus Ante',
  'Serratus Anterior',
  'Soleus',
  'Splenius',
  'Sternocleidomastoid',
  'Subscapularis',
  'Tensor Fasciae Latae',
  'Teres Major',
  'Teres Minor',
  'Tibialis Anterior',
  'Transverse Abdominis',
  'Trapezius Lower Fibers',
  'Trapezius Middle Fibers',
  'Trapezius Upper Fibers',
  'Triceps Brachii',
  'Wrist Extensors',
  'Wrist Flexors',
] as const;

/** Story 13-03 — every `exercise_type` in the seeded dataset. */
export const EXERCISE_TYPES = ['weight_reps', 'duration', 'distance_duration'] as const;

export type ExerciseType = (typeof EXERCISE_TYPES)[number];

/** Story 13-02 — the admin browser's Missing filter. */
export type MissingMedia = 'image' | 'video' | 'both';

export const MISSING_MEDIA_OPTIONS: readonly MissingMedia[] = ['image', 'video', 'both'];

/** Story 13-02 — `GET /admin/exercises/stats`. */
export interface MissingMediaCounts {
  total: number;
  missingImage: number;
  missingVideo: number;
  missingBoth: number;
}

export type ExerciseSource = 'dataset' | 'custom';

/** Story 13-02 — one row of `GET /admin/exercises`. Optional fields are
 * absent (never `null`/`''`) when the exercise has no value. */
export interface AdminExercise {
  id: string;
  name: string;
  imageUrl?: string;
  videoUrl?: string;
  equipments: string[];
  bodyParts: string[];
  exerciseType: string;
  targetMuscles?: string[];
  synergistMuscles?: string[];
  sortPriority: number;
  source: ExerciseSource;
  editedFields: string[];
  hidden: boolean;
  /** Story 16-04 — only on a single exercise (`GET /admin/exercises/:id`). */
  instructions?: string[];
  tips?: string[];
  overview?: string;
  lyftaId?: string;
  legacyImageUrl?: string;
  legacyVideoUrl?: string;
  /** Why the seed hid it ("duplicate", "female-variant", …). */
  hiddenReason?: string;
}
