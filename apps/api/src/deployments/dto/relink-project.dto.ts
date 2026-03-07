import { IsString } from 'class-validator';

export class RelinkProjectDto {
  @IsString()
  tokenAddress: string;

  @IsString()
  saleAddress: string;
}
