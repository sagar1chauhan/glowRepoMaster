import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { MemberJwtGuard } from '../guards/member-jwt.guard';
import { MemberDietService } from './member-diet.service';

@Controller('api/user/diet-plan')
@UseGuards(MemberJwtGuard)
export class MemberDietController {
  constructor(private readonly dietService: MemberDietService) {}

  @Get()
  async getDietPlan(@Req() req: any) {
    return this.dietService.getDietPlan(req.user.id);
  }

  @Get('today')
  async getTodayDietPlan(@Req() req: any) {
    return this.dietService.getTodayDietPlan(req.user.id);
  }
}
