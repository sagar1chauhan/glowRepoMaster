import { IsString, IsNotEmpty, IsIn, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateMemberFeedbackDto {
  @IsString()
  @IsIn(['Suggestion', 'Complaint', 'Compliment'])
  type!: string;

  @IsString()
  @IsNotEmpty()
  message!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;
}
