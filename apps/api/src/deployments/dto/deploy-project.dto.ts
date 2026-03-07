import { IsString, IsNumber, Min, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class DeployProjectDto {
  @IsString()
  projectId: string;

  @IsString()
  @MaxLength(100)
  tokenName: string;

  @IsString()
  @MaxLength(20)
  tokenSymbol: string;

  @IsString()
  rate: string;

  @IsString()
  softCap: string;

  @IsString()
  hardCap: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  startTime: number;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  endTime: number;
}
