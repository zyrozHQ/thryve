import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './core/bootstrap';
import { applyAppTimezone } from './core/config/timezone';

async function bootstrap() {
  // AppModule's import above already loaded and validated the env
  // (ConfigModule.forRoot runs at import time), so APP_TIMEZONE is known
  // here — apply it before anything reads the clock.
  applyAppTimezone(process.env.APP_TIMEZONE);
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  const port = process.env.PORT || 3000;
  await app.listen(port);
  Logger.log(`🚀 Application is running on: http://localhost:${port}/api`);
  Logger.log(`Timezone: ${process.env.APP_TIMEZONE || `${Intl.DateTimeFormat().resolvedOptions().timeZone} (machine default — set APP_TIMEZONE in production)`}`);
}

bootstrap();
