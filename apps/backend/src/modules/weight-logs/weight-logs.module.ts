import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProfileModule } from '../profile/profile.module';
import { WeightLog, WeightLogSchema } from './schemas/weight-log.schema';
import { WeightLogsController } from './weight-logs.controller';
import { WeightLogsRepository } from './weight-logs.repository';
import { WeightLogsService } from './weight-logs.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: WeightLog.name, schema: WeightLogSchema }]), ProfileModule],
  controllers: [WeightLogsController],
  providers: [WeightLogsService, WeightLogsRepository],
})
export class WeightLogsModule {}
