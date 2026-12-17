import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import type { User } from '@supabase/supabase-js';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ProfilesService } from './profiles.service';

@Controller('profiles')
@UseGuards(JwtAuthGuard)
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get('me')
  getMe(@CurrentUser() user: User) {
    return this.profilesService.getMyProfile(user.id, user.email);
  }

  @Patch('me')
  updateMe(@CurrentUser() user: User, @Body() body: unknown) {
    return this.profilesService.updateMyProfile(user.id, body);
  }
}
