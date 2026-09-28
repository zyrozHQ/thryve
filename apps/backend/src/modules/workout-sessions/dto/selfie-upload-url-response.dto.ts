export class SelfieUploadUrlResponseDto {
  uploadUrl!: string;
  key!: string;

  static from(uploadUrl: string, key: string): SelfieUploadUrlResponseDto {
    const dto = new SelfieUploadUrlResponseDto();
    dto.uploadUrl = uploadUrl;
    dto.key = key;
    return dto;
  }
}
