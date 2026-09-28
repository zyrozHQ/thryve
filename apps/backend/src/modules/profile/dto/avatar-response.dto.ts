export class AvatarResponseDto {
  avatarUrl!: string;

  static from(avatarUrl: string): AvatarResponseDto {
    const dto = new AvatarResponseDto();
    dto.avatarUrl = avatarUrl;
    return dto;
  }
}
