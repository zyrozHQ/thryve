import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/**
 * How far the end-of-day habit sweep has got — the last calendar day
 * ("YYYY-MM-DD", server-local) whose unchecked due habits have been marked
 * `Missed`. Lets a catch-up sweep resume after days the server slept
 * through (see `HabitSweepService.catchUp`). One document per `key`.
 */
@Schema({ collection: 'sweep_state', timestamps: true })
export class SweepState {
  @Prop({ required: true, unique: true })
  key!: string;

  @Prop({ required: true })
  lastSweptDate!: string;
}

export type SweepStateDocument = HydratedDocument<SweepState>;
export const SweepStateSchema = SchemaFactory.createForClass(SweepState);
