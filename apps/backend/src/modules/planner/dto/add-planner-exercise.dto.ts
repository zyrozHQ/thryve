import { IsMongoId } from 'class-validator';

export class AddPlannerExerciseDto {
  @IsMongoId()
  exerciseId!: string;
}
