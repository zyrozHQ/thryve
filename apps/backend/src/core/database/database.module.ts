import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

// Global so any feature module can @InjectModel/@InjectConnection without
// re-importing this module — see docs/standards/backend.md's Database section.
@Global()
@Module({
  imports: [
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('app.mongodbUri'),
        // Don't block app bootstrap on the DB being reachable — the app should
        // still start and serve /health (reporting the outage) even if MongoDB
        // is down, rather than crash-looping on every boot.
        lazyConnection: true,
        serverSelectionTimeoutMS: 5000,
      }),
    }),
  ],
  exports: [MongooseModule],
})
export class DatabaseModule {}
