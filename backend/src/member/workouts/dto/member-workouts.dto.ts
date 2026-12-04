import { IsString, IsNotEmpty, IsArray, IsOptional, IsUUID } from 'class-validator';

export class LogWorkoutDto {
  @IsUUID()
  @IsNotEmpty()
  workoutId!: string;

  @IsString()
  @IsNotEmpty()
  day!: string;

  @IsOptional()
  @IsArray()
  completedExercises?: string[];
}

export class WorkoutStatusQueryDto {
  @IsOptional()
  @IsString()
  workoutId?: string;
}
