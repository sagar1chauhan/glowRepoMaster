import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { MemberJwtGuard } from '../guards/member-jwt.guard';
import { MemberStoriesService } from './member-stories.service';

@Controller('api/user')
@UseGuards(MemberJwtGuard)
export class MemberStoriesController {
  constructor(private readonly storiesService: MemberStoriesService) {}

  @Get('trainer/stories')
  async getStories(@Req() req: any) {
    return this.storiesService.getStories(req.user.gym_id);
  }

  @Get('trainers/present')
  async getPresentTrainers(@Req() req: any) {
    return this.storiesService.getPresentTrainers(req.user.gym_id);
  }
}
