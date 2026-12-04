import { IsInt, Min, Max, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateWaterIntakeDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(30)
  glasses!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  target?: number;
}
