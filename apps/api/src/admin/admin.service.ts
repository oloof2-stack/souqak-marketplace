import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ADMIN_ROLES, type AdminRole } from '../common/decorators/roles.decorator';
import { DatabaseService } from '../database/database.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  assertRecord,
  parsePagination,
  requireEnum,
  requireUuid,
} from '../common/validation';

@Injectable()
export class AdminService {
  constructor(
    private readonly db: DatabaseService,
    private readonly notifications: NotificationsService,
  ) {}

  async getDashboard() {
    const [stats] = await this.db.sql`
      SELECT
        (SELECT COUNT(*)::int FROM marketplace.profiles) AS users_count,
        (SELECT COUNT(*)::int FROM marketplace.sellers WHERE status = 'active') AS active_sellers,
        (SELECT COUNT(*)::int FROM marketplace.sellers WHERE status = 'pending') AS pending_sellers,
        (SELECT COUNT(*)::int FROM marketplace.products WHERE is_active = TRUE) AS active_products,
        (SELECT COUNT(*)::int FROM marketplace.orders) AS orders_count,
        (SELECT COALESCE(SUM(total_amount), 0)::text FROM marketplace.orders WHERE status IN ('paid', 'processing', 'completed')) AS total_revenue
    `;
    return stats;
  }

  async listSellers(status?: string) {
    const sql = this.db.sql;
    return sql`
      SELECT s.*, p.full_name, p.phone
      FROM marketplace.sellers s
      JOIN marketplace.profiles p ON p.id = s.user_id
      ${status ? sql`WHERE s.status = ${status}` : sql``}
      ORDER BY s.created_at DESC
    `;
  }

  async updateSellerStatus(actorId: string, sellerIdRaw: string, body: unknown) {
    const sellerId = requireUuid(sellerIdRaw, 'sellerId');
    const payload = assertRecord(body);
    const status = requireEnum(
      payload.status,
      ['pending', 'active', 'suspended'] as const,
      'status',
    );

    return this.db.transaction(async (tx) => {
      const [updated] = await tx<{ id: string; user_id: string; store_name: string; status: string }[]>`
        UPDATE marketplace.sellers
        SET status = ${status}
        WHERE id = ${sellerId}
        RETURNING *
      `;
      if (!updated) {
        throw new NotFoundException('Seller not found');
      }

      await tx`
        INSERT INTO marketplace.audit_logs (actor_id, action, entity_type, entity_id, details)
        VALUES (${actorId}, 'seller.status_updated', 'seller', ${sellerId}, ${JSON.stringify({ status })}::jsonb)
      `;

      await this.notifications.createNotification(
        {
          userId: updated.user_id,
          title: `تحديث حالة متجر "${updated.store_name}"`,
          message:
            status === 'active'
              ? 'تمت الموافقة على متجرك ويمكنك الآن إضافة المنتجات.'
              : `تم تغيير حالة متجرك إلى: ${status}`,
          notificationType: 'seller',
        },
        tx,
      );

      return updated;
    });
  }

  async listProducts() {
    return this.db.sql`
      SELECT p.*, s.store_name AS seller_store_name, c.name_ar AS category_name_ar
      FROM marketplace.products p
      LEFT JOIN marketplace.sellers s ON s.id = p.seller_id
      LEFT JOIN marketplace.categories c ON c.id = p.category_id
      ORDER BY p.created_at DESC
    `;
  }

  async updateProductStatus(actorId: string, productIdRaw: string, body: unknown) {
    const productId = requireUuid(productIdRaw, 'productId');
    const payload = assertRecord(body);
    const isActive = Boolean(payload.isActive ?? payload.is_active);

    return this.db.transaction(async (tx) => {
      const [updated] = await tx`
        UPDATE marketplace.products
        SET is_active = ${isActive}
        WHERE id = ${productId}
        RETURNING *
      `;
      if (!updated) {
        throw new NotFoundException('Product not found');
      }

      await tx`
        INSERT INTO marketplace.audit_logs (actor_id, action, entity_type, entity_id, details)
        VALUES (${actorId}, 'product.status_updated', 'product', ${productId}, ${JSON.stringify({ isActive })}::jsonb)
      `;

      return updated;
    });
  }

  async listOrders(pageRaw?: string, limitRaw?: string) {
    const { page, limit, offset } = parsePagination(pageRaw, limitRaw);
    const items = await this.db.sql`
      SELECT
        o.id,
        o.order_number::text AS order_number,
        o.customer_id,
        o.status,
        o.total_amount,
        o.currency,
        o.created_at,
        o.updated_at,
        p.full_name AS customer_name
      FROM marketplace.orders o
      LEFT JOIN marketplace.profiles p ON p.id = o.customer_id
      ORDER BY o.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
    const [{ count }] = await this.db.sql<{ count: string }[]>`
      SELECT COUNT(*)::text AS count FROM marketplace.orders
    `;
    return { items, pagination: { page, limit, total: Number(count) } };
  }

  async updateOrderStatus(actorId: string, orderIdRaw: string, body: unknown) {
    const orderId = requireUuid(orderIdRaw, 'orderId');
    const payload = assertRecord(body);
    const status = requireEnum(
      payload.status,
      ['pending', 'paid', 'processing', 'completed', 'cancelled', 'refunded'] as const,
      'status',
    );

    return this.db.transaction(async (tx) => {
      const [updated] = await tx<{ id: string; order_number: string; customer_id: string; status: string }[]>`
        UPDATE marketplace.orders
        SET status = ${status}, updated_at = NOW()
        WHERE id = ${orderId}
          AND ((status = 'paid' AND ${status} = 'processing')
            OR (status = 'processing' AND ${status} = 'completed'))
        RETURNING id, order_number::text AS order_number, customer_id, status
      `;
      if (!updated) {
        throw new BadRequestException('Order status transition is not allowed');
      }

      await tx`
        INSERT INTO marketplace.audit_logs (actor_id, action, entity_type, entity_id, details)
        VALUES (${actorId}, 'order.status_updated', 'order', ${orderId}, ${JSON.stringify({ status })}::jsonb)
      `;

      await this.notifications.createNotification(
        {
          userId: updated.customer_id,
          title: `تحديث حالة الطلب #${updated.order_number}`,
          message: `حالة طلبك الآن: ${status}`,
          notificationType: 'order',
        },
        tx,
      );

      return updated;
    });
  }

  async listRoles() {
    return this.db.sql`
      SELECT r.*, p.full_name
      FROM marketplace.admin_roles r
      LEFT JOIN marketplace.profiles p ON p.id = r.user_id
      ORDER BY r.created_at DESC
    `;
  }

  async assignRole(actorId: string, body: unknown) {
    const payload = assertRecord(body);
    const targetUserId = requireUuid(payload.userId ?? payload.user_id, 'userId');
    const role = requireEnum<AdminRole>(payload.role, ADMIN_ROLES, 'role');

    return this.db.transaction(async (tx) => {
      await tx`
        INSERT INTO marketplace.profiles (id)
        VALUES (${targetUserId})
        ON CONFLICT (id) DO NOTHING
      `;

      const [assigned] = await tx`
        INSERT INTO marketplace.admin_roles (user_id, role, is_active)
        VALUES (${targetUserId}, ${role}, TRUE)
        ON CONFLICT (user_id, role)
        DO UPDATE SET is_active = TRUE
        RETURNING *
      `;

      await tx`
        INSERT INTO marketplace.audit_logs (actor_id, action, entity_type, entity_id, details)
        VALUES (${actorId}, 'admin_role.assigned', 'admin_role', ${assigned.id as string}, ${JSON.stringify({ targetUserId, role })}::jsonb)
      `;

      return assigned;
    });
  }

  async listAuditLogs(pageRaw?: string, limitRaw?: string) {
    const { page, limit, offset } = parsePagination(pageRaw, limitRaw);
    const items = await this.db.sql`
      SELECT * FROM marketplace.audit_logs
      ORDER BY created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
    return { items, pagination: { page, limit } };
  }
}
