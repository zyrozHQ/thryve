import { IsIn } from 'class-validator';

/** Same two types the old direct-upload path validated — enforced here as
 * the exact `Content-Type` the presigned URL's signature binds the client's
 * PUT to (a mismatched header fails the signature at R2, not here). */
export const ALLOWED_SELFIE_CONTENT_TYPES = ['image/jpeg', 'image/png'] as const;

export class CreateSelfieUploadUrlDto {
  @IsIn(ALLOWED_SELFIE_CONTENT_TYPES)
  contentType!: (typeof ALLOWED_SELFIE_CONTENT_TYPES)[number];
}
