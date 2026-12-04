import {
  Controller,
  Get,
  Put,
  Patch,
  Delete,
  Body,
  Req,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MemberJwtGuard } from '../guards/member-jwt.guard';
import { MemberProfileService } from './member-profile.service';
import type { UploadedPhotoFile } from './member-profile.service';
import { UpdateMemberProfileDto } from './dto/member-profile.dto';

@Controller('api/user')
@UseGuards(MemberJwtGuard)
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class MemberProfileController {
  constructor(private readonly profileService: MemberProfileService) {}

  @Get('profile')
  async getProfile(@Req() req: any) {
    return this.profileService.getProfile(req.user.id);
  }

  @Put('profile')
  @UseInterceptors(FileInterceptor('photo'))
  async updateProfilePut(
    @Req() req: any,
    @Body() dto: UpdateMemberProfileDto,
    @UploadedFile() file?: UploadedPhotoFile,
  ) {
    return this.profileService.updateProfile(req.user.id, dto, file);
  }

  @Patch('profile')
  @UseInterceptors(FileInterceptor('photo'))
  async updateProfilePatch(
    @Req() req: any,
    @Body() dto: UpdateMemberProfileDto,
    @UploadedFile() file?: UploadedPhotoFile,
  ) {
    return this.profileService.updateProfile(req.user.id, dto, file);
  }

  @Delete('account')
  async deleteAccount(@Req() req: any) {
    return this.profileService.deleteAccount(req.user.id);
  }
}
