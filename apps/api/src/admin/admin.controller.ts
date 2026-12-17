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
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @Roles('owner', 'admin', 'manager', 'support', 'finance')
  getDashboard() {
    return this.adminService.getDashboard();
  }

  @Get('sellers')
  @Roles('owner', 'admin', 'manager')
  listSellers(@Query('status') status?: string) {
    return this.adminService.listSellers(status);
  }

  @Patch('sellers/:id/status')
  @Roles('owner', 'admin', 'manager')
  updateSellerStatus(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.adminService.updateSellerStatus(user.id, id, body);
  }

  @Get('products')
  @Roles('owner', 'admin', 'manager')
  listProducts() {
    return this.adminService.listProducts();
  }

  @Patch('products/:id/status')
  @Roles('owner', 'admin', 'manager')
  updateProductStatus(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.adminService.updateProductStatus(user.id, id, body);
  }

  @Get('orders')
  @Roles('owner', 'admin', 'manager', 'support', 'finance')
  listOrders(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.listOrders(page, limit);
  }

  @Patch('orders/:id/status')
  @Roles('owner', 'admin', 'manager', 'support')
  updateOrderStatus(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.adminService.updateOrderStatus(user.id, id, body);
  }

  @Get('roles')
  @Roles('owner', 'admin')
  listRoles() {
    return this.adminService.listRoles();
  }

  @Post('roles')
  @Roles('owner')
  assignRole(@CurrentUser() user: User, @Body() body: unknown) {
    return this.adminService.assignRole(user.id, body);
  }

  @Get('audit-logs')
  @Roles('owner', 'admin')
  listAuditLogs(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.listAuditLogs(page, limit);
  }
}
