import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/**
 * One document per **calendar date** (not weekday — that's the Planner's
 * job) — Story 06-02's per-exercise DONE state for "today." `exerciseId`
 * strings, not `PlannerEntry` ids: addressed by exercise (the endpoint's
 * own `:exerciseId` path param), and a day's Planner entries are already
 * guaranteed unique per exerciseId (Story 05-02's duplicate blocking), so
 * there's no ambiguity in using it as the key here too.
 *
 * Every write this module ever does is scoped to the literal current date
 * (`WorkoutSessionsService` never accepts a `:date` param) — a past date's
 * document, once created, is structurally unreachable for further writes,
 * which is what actually satisfies Criterion 4 ("locked once the day rolls
 * over"), not an explicit boundary check.
 */
@Schema({ collection: 'workout_sessions', timestamps: true })
export class WorkoutSession {
  @Prop({ required: true, unique: true })
  date!: string;

  @Prop({ type: [String], default: [] })
  doneExerciseIds!: string[];

  /**
   * Story 06-05 — set (or re-set, on a later re-completion) once every
   * planned exercise is DONE and `POST .../complete` is called. This IS
   * the day's single Ledger/Session Detail entry (`docs/spec/spec.md#06`
   * Flow D.1) — there's no separate Ledger collection; a "completed
   * session" is just this same per-date document with `completedAt` set.
   * Un-marking an exercise afterward does NOT clear this (the historical
   * record of "this day was completed at time X" stands) — it only
   * affects whether a *new* completion is currently allowed, which is
   * recomputed fresh from `doneExerciseIds` on every request, never
   * trusted from client state.
   */
  @Prop({ type: Date, default: null })
  completedAt!: Date | null;

  /**
   * Story 06-04 — the selfie's public URL, populated on capture. Modeled
   * as a plain nullable field from the start (Story 06-05) so the
   * Completion Summary could already handle "no selfie" correctly before
   * this story unblocked, without a schema retrofit.
   */
  @Prop({ type: String, default: null })
  selfieUrl!: string | null;

  /**
   * The R2 object key backing `selfieUrl` — needed (not derivable from the
   * public URL alone, which may sit behind a custom domain) so a
   * re-capture can delete the *previous* object from storage (Criterion 4)
   * before writing the new one. Never exposed in any response DTO.
   */
  @Prop({ type: String, default: null })
  selfieKey!: string | null;
}

export type WorkoutSessionDocument = HydratedDocument<WorkoutSession>;
export const WorkoutSessionSchema = SchemaFactory.createForClass(WorkoutSession);
