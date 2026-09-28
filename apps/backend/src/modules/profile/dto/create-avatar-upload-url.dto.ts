import { IsIn } from 'class-validator';

/** Same allowed types as Story 06-04's selfie upload — enforced here as the
 * exact `Content-Type` the presigned URL's signature binds the client's PUT
 * to (a mismatched header fails the signature at R2, not here). */
export const ALLOWED_AVATAR_CONTENT_TYPES = ['image/jpeg', 'image/png'] as const;

export class CreateAvatarUploadUrlDto {
  @IsIn(ALLOWED_AVATAR_CONTENT_TYPES)
  contentType!: (typeof ALLOWED_AVATAR_CONTENT_TYPES)[number];
}
