import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { MemberJwtGuard } from '../guards/member-jwt.guard';
import { MemberFeedbackService } from './member-feedback.service';
import { CreateMemberFeedbackDto } from './dto/member-feedback.dto';

@Controller('api/user/feedback')
@UseGuards(MemberJwtGuard)
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class MemberFeedbackController {
  constructor(private readonly feedbackService: MemberFeedbackService) {}

  @Get()
  async getHistory(@Req() req: any) {
    return this.feedbackService.getHistory(req.user.id);
  }

  @Post()
  async create(@Req() req: any, @Body() dto: CreateMemberFeedbackDto) {
    return this.feedbackService.create(req.user.id, dto);
  }
}
