import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { assertRecord, requireNonEmptyString, requireNumber } from '../common/validation';
import { CouponsService } from './coupons.service';

@Controller('coupons')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @Post('validate')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async validate(@Body() body: unknown) {
    const payload = assertRecord(body);
    const code = requireNonEmptyString(payload.code, 'code', 50);
    const subtotal = requireNumber(payload.subtotal, 'subtotal', { min: 0.01 });
    const result = await this.couponsService.validateForSubtotal(code, subtotal);
    return {
      code: result.coupon.code,
      discountType: result.coupon.discount_type,
      discountAmount: result.discountAmount,
      finalTotal: Math.max(0, Number((subtotal - result.discountAmount).toFixed(2))),
    };
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('owner', 'admin', 'manager')
  listAll() {
    return this.couponsService.listAll();
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('owner', 'admin', 'manager')
  create(@Body() body: unknown) {
    return this.couponsService.create(body);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('owner', 'admin', 'manager')
  update(@Param('id') id: string, @Body() body: unknown) {
    return this.couponsService.update(id, body);
  }
}
