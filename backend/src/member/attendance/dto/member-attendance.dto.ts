import { IsOptional, IsString } from 'class-validator';

export class ScanAttendanceDto {
  @IsOptional()
  @IsString()
  gymId?: string;
}
