/** One field-level validation failure — see docs/standards/api.md's 400/422 example. */
export interface ApiValidationErrorDetail {
  field: string;
  message: string;
}

/**
 * RFC 9457 Problem Details — the shape every 4xx/5xx response uses
 * (media type `application/problem+json`). See docs/standards/api.md.
 */
export interface ApiProblemDetails {
  type?: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  errors?: ApiValidationErrorDetail[];
  requestId?: string;
}
