export class SelfieResponseDto {
  selfieUrl!: string;

  static from(selfieUrl: string): SelfieResponseDto {
    const dto = new SelfieResponseDto();
    dto.selfieUrl = selfieUrl;
    return dto;
  }
}
