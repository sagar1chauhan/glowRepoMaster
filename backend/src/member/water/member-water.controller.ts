import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { MemberJwtGuard } from '../guards/member-jwt.guard';
import { MemberWaterService } from './member-water.service';
import { UpdateWaterIntakeDto } from './dto/member-water.dto';

@Controller('api/user/water-intake')
@UseGuards(MemberJwtGuard)
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class MemberWaterController {
  constructor(private readonly waterService: MemberWaterService) {}

  @Get()
  async getToday(@Req() req: any) {
    return this.waterService.getTodayWaterIntake(req.user.id);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  async updateToday(@Req() req: any, @Body() dto: UpdateWaterIntakeDto) {
    return this.waterService.upsertWaterIntake(
      req.user.id,
      dto.glasses,
      dto.target ?? 8,
    );
  }
}
