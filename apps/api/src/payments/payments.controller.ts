import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import type { User } from '@supabase/supabase-js';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PaymentsService } from './payments.service';

@Controller('payments')
@UseGuards(JwtAuthGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('order/:orderId')
  listByOrder(@CurrentUser() user: User, @Param('orderId') orderId: string) {
    return this.paymentsService.listByOrder(user.id, orderId);
  }

  @Post('order/:orderId/confirm')
  confirm(
    @CurrentUser() user: User,
    @Param('orderId') orderId: string,
    @Body() body: unknown,
  ) {
    return this.paymentsService.confirmOrderPayment(user.id, orderId, body);
  }
}
