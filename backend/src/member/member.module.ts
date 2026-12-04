import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DatabaseModule } from '../database/database.module';
import {
  MemberJwtStrategy,
  resolveMemberJwtSecret,
} from './guards/member-jwt.strategy';
import { MemberJwtGuard } from './guards/member-jwt.guard';
import { MemberAuthController } from './auth/member-auth.controller';
import { MemberAuthService } from './auth/member-auth.service';
import { MemberProfileController } from './profile/member-profile.controller';
import { MemberProfileService } from './profile/member-profile.service';
import { MemberAttendanceController } from './attendance/member-attendance.controller';
import { MemberAttendanceService } from './attendance/member-attendance.service';
import { MemberWorkoutsController } from './workouts/member-workouts.controller';
import { MemberWorkoutsService } from './workouts/member-workouts.service';
import { MemberDietController } from './diet/member-diet.controller';
import { MemberDietService } from './diet/member-diet.service';
import { MemberWaterController } from './water/member-water.controller';
import { MemberWaterService } from './water/member-water.service';
import { MemberFeedbackController } from './feedback/member-feedback.controller';
import { MemberFeedbackService } from './feedback/member-feedback.service';
import { MemberStoriesController } from './stories/member-stories.controller';
import { MemberStoriesService } from './stories/member-stories.service';

@Module({
  imports: [
    PassportModule,
    DatabaseModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        secret: resolveMemberJwtSecret(configService),
        signOptions: { expiresIn: '1h', audience: 'glowrep-member' },
      }),
    }),
  ],
  controllers: [
    MemberAuthController,
    MemberProfileController,
    MemberAttendanceController,
    MemberWorkoutsController,
    MemberDietController,
    MemberWaterController,
    MemberFeedbackController,
    MemberStoriesController,
  ],
  providers: [
    MemberJwtStrategy,
    MemberJwtGuard,
    MemberAuthService,
    MemberProfileService,
    MemberAttendanceService,
    MemberWorkoutsService,
    MemberDietService,
    MemberWaterService,
    MemberFeedbackService,
    MemberStoriesService,
  ],
  exports: [MemberAuthService],
})
export class MemberModule {}
