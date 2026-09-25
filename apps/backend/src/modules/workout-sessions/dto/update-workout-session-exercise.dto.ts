import { IsBoolean } from 'class-validator';

export class UpdateWorkoutSessionExerciseDto {
  @IsBoolean()
  isDone!: boolean;
}
