export class AvatarUploadUrlResponseDto {
  uploadUrl!: string;
  key!: string;

  static from(uploadUrl: string, key: string): AvatarUploadUrlResponseDto {
    const dto = new AvatarUploadUrlResponseDto();
    dto.uploadUrl = uploadUrl;
    dto.key = key;
    return dto;
  }
}
