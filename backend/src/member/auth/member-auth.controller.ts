import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Req,
  UsePipes,
  ValidationPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { MemberAuthService } from './member-auth.service';
import {
  SendOtpDto,
  RegisterMemberDto,
  VerifyOtpDto,
  RefreshTokenDto,
} from './dto/member-auth.dto';
import { MemberJwtGuard } from '../guards/member-jwt.guard';

@Controller('api/user/auth')
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class MemberAuthController {
  constructor(private readonly memberAuthService: MemberAuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.OK)
  async register(@Body() dto: RegisterMemberDto) {
    return this.memberAuthService.registerMember(dto.name, dto.mobile);
  }

  @Post('send-otp')
  @HttpCode(HttpStatus.OK)
  async sendOtp(@Body() dto: SendOtpDto) {
    return this.memberAuthService.sendOtp(dto.mobile, dto.name);
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.memberAuthService.verifyOtp(dto.mobile, dto.otp);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.memberAuthService.refresh(dto.refreshToken);
  }

  @UseGuards(MemberJwtGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: any) {
    return this.memberAuthService.logout(req.user.id);
  }

  @UseGuards(MemberJwtGuard)
  @Get('me')
  async me(@Req() req: any) {
    return this.memberAuthService.getMe(req.user.id);
  }
}
