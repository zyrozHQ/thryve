import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ExercisesModule } from '../exercises/exercises.module';
import { AdminExercisesController } from './admin-exercises.controller';
import { AdminMediaSuggestionsController } from './admin-media-suggestions.controller';
import { AdminExercisesService } from './admin-exercises.service';
import { AdminController } from './admin.controller';
import { MediaSuggestionsRepository } from './media-suggestions.repository';
import { MediaSuggestionsService } from './media-suggestions.service';
import { MediaUrlValidator } from './media-url.validator';
import { MediaSuggestion, MediaSuggestionSchema } from './schemas/media-suggestion.schema';

@Module({
  imports: [ExercisesModule, MongooseModule.forFeature([{ name: MediaSuggestion.name, schema: MediaSuggestionSchema }])],
  controllers: [AdminController, AdminExercisesController, AdminMediaSuggestionsController],
  providers: [AdminExercisesService, MediaUrlValidator, MediaSuggestionsRepository, MediaSuggestionsService],
})
export class AdminModule {}
