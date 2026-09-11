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
  // `transform: true` is needed for query-param DTOs (e.g. Story 02-02's
  // pagination `page`/`limit`) — without it, class-transformer's `@Type()`
  // never runs, so numeric query params stay raw strings and DTO defaults
  // never apply.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());
  return app;
}
