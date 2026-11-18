import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { PlannerEntry, PlannerEntrySchema } from './planner-day.schema';

/**
 * Story 17-01 — a one-time plan: the exercise list for one calendar date,
 * replacing that weekday's weekly plan (`planner`) for that date only.
 * At most one document per date. An existing document with no entries is
 * an explicit rest day — different from "no document", which means the
 * weekday's plan applies. Created lazily on the first write, never seeded.
 */
@Schema({ collection: 'dated_plans', timestamps: true })
export class DatedPlan {
  /** `YYYY-MM-DD`, the backend's local calendar day (see habits/date.util). */
  @Prop({ type: String, required: true, unique: true })
  date!: string;

  @Prop({ type: [PlannerEntrySchema], default: [] })
  entries!: PlannerEntry[];
}

export type DatedPlanDocument = HydratedDocument<DatedPlan>;
export const DatedPlanSchema = SchemaFactory.createForClass(DatedPlan);
