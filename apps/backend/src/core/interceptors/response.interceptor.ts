import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { ApiSuccess } from '@shared-types';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { PaginatedResponse } from './paginated-response';

/**
 * Wraps every success response in the project's `{ data }` envelope — or
 * `{ data, meta: { pagination } }` when the controller returns a
 * `PaginatedResponse` (see that file). See docs/standards/api.md.
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiSuccess<T>> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<ApiSuccess<T>> {
    return next.handle().pipe(
      map((result) => {
        if (result instanceof PaginatedResponse) {
          return { data: result.items, meta: { pagination: result.pagination } } as ApiSuccess<T>;
        }
        return { data: result };
      }),
    );
  }
}
