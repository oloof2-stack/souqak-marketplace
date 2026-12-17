import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DatabaseService } from '../../database/database.service';
import { ROLES_KEY, type AdminRole } from '../decorators/roles.decorator';
import type { AuthenticatedRequest } from './jwt-auth.guard';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly db: DatabaseService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<AdminRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.user) {
      throw new ForbiddenException('Authenticated user required');
    }

    const rows = await this.db.sql<{ role: AdminRole }[]>`
      SELECT role
      FROM marketplace.admin_roles
      WHERE user_id = ${request.user.id}
        AND is_active = TRUE
        AND role = ANY(${requiredRoles})
      LIMIT 1
    `;

    if (rows.length === 0) {
      throw new ForbiddenException('Insufficient administrative permissions');
    }

    return true;
  }
}
