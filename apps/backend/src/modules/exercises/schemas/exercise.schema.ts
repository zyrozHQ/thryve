import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import type { ExerciseSource } from '@shared-types';

/**
 * The real exercise catalog, seeded from `dataset/massaged_excersise.json`
 * (see `src/scripts/seed-exercises.ts`) — read-only in-app, reseeded when
 * the source dataset changes. Field names are camelCase ports of the
 * source's snake_case fields (`image_url` → `imageUrl`, etc.); `_id` is the
 * source's own stable id (already valid ObjectId hex), not auto-generated,
 * so re-seeding upserts in place rather than creating duplicates.
 *
 * Story 16-02 — the source is now `dataset/catalog.json` (Lyfta merged onto
 * the old catalog), which adds instructions, tips and overview, Lyfta's id,
 * and the old media URLs as `legacyImageUrl`/`legacyVideoUrl`.
 */
@Schema({ collection: 'exercises', timestamps: true })
export class Exercise {
  @Prop({ required: true })
  name!: string;

  // Optional fields (Criterion 2): absent from the source (empty string,
  // null, or missing key) means genuinely absent here too — the seed script
  // omits the key entirely rather than writing '' or null, so these read as
  // `undefined`, never a falsy placeholder a UI could mistake for real data.
  @Prop()
  imageUrl?: string;

  @Prop()
  videoUrl?: string;

  @Prop({ type: [String], required: true })
  equipments!: string[];

  @Prop({ type: [String], required: true })
  bodyParts!: string[];

  @Prop({ required: true })
  exerciseType!: string;

  // `default: undefined` overrides Mongoose's own default of defaulting
  // every array path to `[]` — without it, an omitted `targetMuscles` would
  // still be stored as `[]`, defeating Criterion 2's "genuinely absent".
  @Prop({ type: [String], default: undefined })
  targetMuscles?: string[];

  @Prop({ type: [String], default: undefined })
  synergistMuscles?: string[];

  // ObjectId, not string — these values are other exercises' own `_id`s
  // (Story 02-01's seed keys every document's `_id` by the source's stable
  // id), so storing them as the real reference type keeps them directly
  // usable in an `_id`/`$in` query or a future `$lookup`, no string<->
  // ObjectId conversion needed at read time.
  @Prop({ type: [Types.ObjectId], required: true })
  relatedExercises!: Types.ObjectId[];

  @Prop({ required: true })
  sortPriority!: number;

  // Story 16-02 — optional like the fields above: absent when the source has none.
  @Prop()
  lyftaId?: string;

  @Prop({ type: [String], default: undefined })
  instructions?: string[];

  @Prop({ type: [String], default: undefined })
  tips?: string[];

  @Prop()
  overview?: string;

  // The media URLs the catalog had before Lyfta's (Story 16-02), kept so
  // the admin can switch back if a Lyfta URL stops working.
  @Prop()
  legacyImageUrl?: string;

  @Prop()
  legacyVideoUrl?: string;

  // Story 16-02 — why the seed hid this exercise (e.g. "duplicate"). Only the
  // seed sets it, and only an exercise with one can be unhidden by the seed.
  @Prop()
  hiddenReason?: string;

  // Story 13-01 — where the exercise came from: the seeded dataset, or one
  // the owner added in the admin. The seed never touches `custom` ones.
  @Prop({ type: String, enum: ['dataset', 'custom'], default: 'dataset' })
  source!: ExerciseSource;

  // Story 13-01 — fields the owner changed by hand in the admin; a re-seed
  // leaves these alone. Existing documents without it read as `[]`.
  @Prop({ type: [String], default: [] })
  editedFields!: string[];

  @Prop({ type: Date, default: null })
  deletedAt!: Date | null;
}


export type ExerciseDocument = HydratedDocument<Exercise>;
export const ExerciseSchema = SchemaFactory.createForClass(Exercise);
