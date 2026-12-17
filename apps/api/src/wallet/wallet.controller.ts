import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import type { User } from '@supabase/supabase-js';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { WalletService } from './wallet.service';

@Controller('wallet')
@UseGuards(JwtAuthGuard)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get()
  getMyWallet(@CurrentUser() user: User) {
    return this.walletService.getMyWallet(user.id);
  }

  @Get('transactions')
  listTransactions(
    @CurrentUser() user: User,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.walletService.listTransactions(user.id, page, limit);
  }

  @Post('deposit')
  deposit(@CurrentUser() user: User, @Body() body: unknown) {
    return this.walletService.deposit(user.id, body);
  }

  @Post('withdraw')
  withdraw(@CurrentUser() user: User, @Body() body: unknown) {
    return this.walletService.withdraw(user.id, body);
  }
}
