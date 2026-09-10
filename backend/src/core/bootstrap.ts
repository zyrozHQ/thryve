import { INestApplication, ValidationPipe } from '@nestjs/common';
import { HttpExceptionFilter } from './exceptions/http-exception.filter';
import { ResponseInterceptor } from './interceptors/response.interceptor';

/**
 * App-level wiring shared by `main.ts` and the e2e test bootstrap, so both
 * exercise the exact same global pipes/interceptors/filters (AC4: wired at
 * the app level, not per-controller).
 */
export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());
  return app;
}
