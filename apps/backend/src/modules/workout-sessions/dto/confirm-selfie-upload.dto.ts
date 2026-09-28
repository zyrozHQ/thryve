import { IsNotEmpty, IsString } from 'class-validator';

export class ConfirmSelfieUploadDto {
  @IsString()
  @IsNotEmpty()
  key!: string;
}
