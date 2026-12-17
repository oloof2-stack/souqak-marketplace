import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import type { User } from '@supabase/supabase-js';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RewardsService } from './rewards.service';

@Controller('rewards')
@UseGuards(JwtAuthGuard)
export class RewardsController {
  constructor(private readonly rewardsService: RewardsService) {}

  @Get()
  getSummary(@CurrentUser() user: User) {
    return this.rewardsService.getSummary(user.id);
  }

  @Get('transactions')
  listTransactions(
    @CurrentUser() user: User,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.rewardsService.listTransactions(user.id, page, limit);
  }

  @Post('redeem')
  redeem(@CurrentUser() user: User, @Body() body: unknown) {
    return this.rewardsService.redeem(user.id, body);
  }
}
