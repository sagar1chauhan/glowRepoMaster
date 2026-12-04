import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { MemberJwtGuard } from '../guards/member-jwt.guard';
import { MemberWorkoutsService } from './member-workouts.service';
import {
  LogWorkoutDto,
  WorkoutStatusQueryDto,
} from './dto/member-workouts.dto';

@Controller('api/user')
@UseGuards(MemberJwtGuard)
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class MemberWorkoutsController {
  constructor(private readonly workoutsService: MemberWorkoutsService) {}

  @Get('workouts')
  async getWorkouts(@Req() req: any) {
    return this.workoutsService.getAssignedWorkouts(req.user.id);
  }

  @Get('workouts/assigned')
  async getAssignedWorkouts(@Req() req: any) {
    return this.workoutsService.getAssignedWorkouts(req.user.id);
  }

  @Get('workouts/status')
  async getWorkoutStatus(
    @Req() req: any,
    @Query() query: WorkoutStatusQueryDto,
  ) {
    return this.workoutsService.getWorkoutStatus(req.user.id, query.workoutId);
  }

  @Get('workouts/stats')
  async getWorkoutStats(@Req() req: any) {
    return this.workoutsService.getWorkoutStats(req.user.id);
  }

  @Post('workouts/log')
  @HttpCode(HttpStatus.OK)
  async logWorkout(@Req() req: any, @Body() dto: LogWorkoutDto) {
    return this.workoutsService.logWorkout(req.user.id, dto);
  }

  @Get('workout-library')
  async getWorkoutLibrary() {
    return this.workoutsService.getWorkoutLibrary();
  }

  @Get('workout-library/:id')
  async getLibraryWorkoutById(@Param('id') id: string) {
    return this.workoutsService.getWorkoutById(id);
  }

  @Get('workouts/:id')
  async getWorkoutById(@Param('id') id: string) {
    return this.workoutsService.getWorkoutById(id);
  }
}
