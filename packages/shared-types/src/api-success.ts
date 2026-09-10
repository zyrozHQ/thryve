/** RFC-agnostic pagination metadata for a collection response — see docs/standards/api.md. */
export interface ApiPaginationMeta {
  totalItems: number;
  itemsPerPage: number;
  totalPages: number;
  currentPage: number;
}

export interface ApiMeta {
  pagination?: ApiPaginationMeta;
}

/**
 * The `{ data }` / `{ data, meta }` success envelope every 2xx response uses.
 * See docs/standards/api.md's "Success Responses" section.
 */
export interface ApiSuccess<T> {
  data: T;
  meta?: ApiMeta;
}
