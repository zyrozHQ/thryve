import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DayOfWeek } from '../../habits/schemas/habit.schema';

@Schema({ _id: false })
export class Checkpoint {
  @Prop({ required: true })
  date!: string;

  @Prop({ required: true })
  targetKg!: number;
}
const CheckpointSchema = SchemaFactory.createForClass(Checkpoint);

/**
 * Story 19-03 — the weight goal with a deadline and the target weight for
 * each weekly weigh-in. One active goal at a time (`key: 'active'`).
 */
@Schema({ timestamps: true, collection: 'goals' })
export class Goal {
  @Prop({ required: true, unique: true, default: 'active' })
  key!: string;

  @Prop({ required: true })
  startDate!: string;

  @Prop({ required: true })
  startWeightKg!: number;

  @Prop({ required: true })
  targetDate!: string;

  @Prop({ required: true })
  targetWeightKg!: number;

  // Explicit `type: String`: the webpack build can't infer the enum's type from
  // its metadata ("Cannot determine a type for Goal.weighInDay") and the server
  // won't start, though ts-jest (the e2e suite) can.
  @Prop({ type: String, required: true, enum: DayOfWeek, default: DayOfWeek.Wed })
  weighInDay!: DayOfWeek;

  @Prop({ type: [CheckpointSchema], default: [] })
  checkpoints!: Checkpoint[];
}

export type GoalDocument = HydratedDocument<Goal>;
export const GoalSchema = SchemaFactory.createForClass(Goal);
