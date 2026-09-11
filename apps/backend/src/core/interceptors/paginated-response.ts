import { ApiPaginationMeta } from '@shared-types';

/**
 * A controller returns this (instead of a plain array/object) for a
 * paginated collection endpoint — `ResponseInterceptor` special-cases it
 * into `{ data: items, meta: { pagination } }` rather than the default
 * `{ data: <whatever was returned> }`. See docs/standards/api.md's
 * "200 OK — paginated collection" shape.
 */
export class PaginatedResponse<T> {
  constructor(
    public readonly items: T[],
    public readonly pagination: ApiPaginationMeta,
  ) {}
}
