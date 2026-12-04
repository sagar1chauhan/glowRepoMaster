import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { MemberJwtGuard } from '../guards/member-jwt.guard';
import { MemberAttendanceService } from './member-attendance.service';
import { ScanAttendanceDto } from './dto/member-attendance.dto';

@Controller('api/user')
@UseGuards(MemberJwtGuard)
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class MemberAttendanceController {
  constructor(private readonly attendanceService: MemberAttendanceService) {}

  @Post('attendance/scan')
  @HttpCode(HttpStatus.OK)
  async scan(@Req() req: any, @Body() dto: ScanAttendanceDto) {
    return this.attendanceService.scan(req.user.id, dto.gymId);
  }

  @Post('attendance/check-in')
  @HttpCode(HttpStatus.OK)
  async checkIn(@Req() req: any, @Body() dto: ScanAttendanceDto) {
    return this.attendanceService.checkIn(req.user.id, dto.gymId);
  }

  @Post('attendance/check-out')
  @HttpCode(HttpStatus.OK)
  async checkOut(@Req() req: any) {
    return this.attendanceService.checkOut(req.user.id);
  }

  @Get('attendance')
  async getAttendance(@Req() req: any) {
    return this.attendanceService.getHistory(req.user.id);
  }

  @Get('attendance/history')
  async getAttendanceHistory(@Req() req: any) {
    return this.attendanceService.getHistory(req.user.id);
  }

  @Get('attendance/today')
  async getTodayAttendance(@Req() req: any) {
    return this.attendanceService.getToday(req.user.id);
  }

  @Get('stats')
  async getStats(@Req() req: any) {
    return this.attendanceService.getStats(req.user.id);
  }
}
