import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { User } from '@supabase/supabase-js';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SellersService } from './sellers.service';

@Controller('sellers')
export class SellersController {
  constructor(private readonly sellersService: SellersService) {}

  @Get()
  listPublic(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.sellersService.listPublic(page, limit);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMine(@CurrentUser() user: User) {
    return this.sellersService.getMine(user.id);
  }

  @Get('me/products')
  @UseGuards(JwtAuthGuard)
  getMyProducts(
    @CurrentUser() user: User,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.sellersService.getMyProducts(user.id, page, limit);
  }

  @Post('apply')
  @UseGuards(JwtAuthGuard)
  apply(@CurrentUser() user: User, @Body() body: unknown) {
    return this.sellersService.apply(user.id, body);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  updateMine(@CurrentUser() user: User, @Body() body: unknown) {
    return this.sellersService.updateMine(user.id, body);
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.sellersService.getById(id);
  }
}
