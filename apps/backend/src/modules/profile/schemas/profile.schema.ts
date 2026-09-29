import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/**
 * Single implicit profile document — no auth, no per-user scoping (see
 * Story 01-02's Technical Notes). Exactly one document is expected to ever
 * exist; the repository upserts against `{}` rather than an id.
 *
 * Values are always stored in metric (kg/cm) — unit toggling (KG/CM vs
 * LBS/IN) is a client-side display concern only, per the story's decision
 * to keep one canonical stored unit.
 */
@Schema({ timestamps: true, collection: 'profiles' })
export class Profile {
  // Definite-assignment (`!`) since these are populated by Mongoose at
  // document-hydration time via the `@Prop()` decorators, not a constructor
  // — otherwise `strictPropertyInitialization` (part of this project's
  // `strict: true`) flags every field.
  @Prop({ required: true })
  currentWeightKg!: number;

  @Prop({ required: true })
  goalWeightKg!: number;

  @Prop({ required: true })
  heightCm!: number;

  @Prop({ required: true })
  bodyFatPercent!: number;

  /**
   * Story 09-01 — no onboarding step ever asks for a name (Splash →
   * Physical Baseline → Health Sync), so this is genuinely absent until
   * the user sets one from Settings — `null`, not a fabricated default.
   */
  @Prop({ type: String, default: null })
  name!: string | null;

  /** The R2 object key of the avatar. Only the key is stored — the bucket
   * is private, so responses mint a short-lived signed `avatarUrl` from it
   * on every read. Also used to delete the *previous* avatar on replace,
   * same pattern as `WorkoutSession.selfieKey`. Never exposed itself. */
  @Prop({ type: String, default: null })
  avatarKey!: string | null;

  @Prop({ type: Date, default: null })
  deletedAt!: Date | null;
}

export type ProfileDocument = HydratedDocument<Profile>;
export const ProfileSchema = SchemaFactory.createForClass(Profile);
