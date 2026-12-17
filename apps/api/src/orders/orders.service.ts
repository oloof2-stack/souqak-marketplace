import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CouponsService } from '../coupons/coupons.service';
import { DatabaseService } from '../database/database.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ProfilesService } from '../profiles/profiles.service';
import { RewardsService } from '../rewards/rewards.service';
import { WalletService } from '../wallet/wallet.service';
import {
  assertRecord,
  optionalString,
  parsePagination,
  requireEnum,
  requireNumber,
  requireNonEmptyString,
  requireUuid,
  roundCurrency,
} from '../common/validation';

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'processing'
  | 'completed'
  | 'cancelled'
  | 'refunded';

export type PaymentMethod = 'wallet' | 'card' | 'cod';

export interface OrderRow {
  id: string;
  order_number: string;
  customer_id: string;
  status: OrderStatus;
  total_amount: string;
  currency: string;
  created_at: string;
  updated_at: string;
}

interface LockedProductRow {
  id: string;
  name_ar: string;
  price: string;
  stock: number;
  is_active: boolean;
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly db: DatabaseService,
    private readonly profiles: ProfilesService,
    private readonly coupons: CouponsService,
    private readonly wallet: WalletService,
    private readonly rewards: RewardsService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(userId: string, body: unknown) {
    const payload = assertRecord(body);
    if (!Array.isArray(payload.items) || payload.items.length === 0 || payload.items.length > 100) {
      throw new BadRequestException('Order must contain between 1 and 100 items');
    }

    const paymentMethod = requireEnum(
      payload.paymentMethod ?? payload.payment_method ?? 'wallet',
      ['wallet', 'card', 'cod'] as const,
      'paymentMethod',
    );
    if (!['wallet'].includes(paymentMethod)) {
      throw new BadRequestException('External payment methods are not enabled');
    }
    const couponCode = optionalString(
      payload.couponCode ?? payload.coupon_code,
      'couponCode',
      50,
    );
    const idempotencyKey = requireNonEmptyString(
      payload.idempotencyKey ?? payload.idempotency_key,
      'idempotencyKey', 150,
    );

    const mergedItems = new Map<string, number>();
    for (const rawItem of payload.items) {
      const item = assertRecord(rawItem, 'Each order item must be an object');
      const productId = requireUuid(
        item.productId ?? item.product_id,
        'productId',
      ).toLowerCase();
      const quantity = requireNumber(item.quantity, 'quantity', {
        min: 1,
        max: 100,
        integer: true,
      });
      const combined = (mergedItems.get(productId) ?? 0) + quantity;
      if (combined > 100) throw new BadRequestException('Maximum quantity per product is 100');
      mergedItems.set(productId, combined);
    }

    const sortedProductIds = [...mergedItems.keys()].sort();

    const fingerprint = JSON.stringify([paymentMethod, couponCode ?? null,
      sortedProductIds.map(id => [id, mergedItems.get(id)])]);
    return this.db.transaction(async (tx) => {
      await this.profiles.ensureProvisioned(userId, tx);
      await tx`SELECT pg_advisory_xact_lock(hashtextextended(${userId + ':' + idempotencyKey}, 0))`;
      const [previous] = await tx<{ fingerprint: string; response: Record<string, unknown> }[]>`
        SELECT fingerprint, response FROM marketplace.order_requests
        WHERE customer_id = ${userId} AND request_key = ${idempotencyKey}
      `;
      if (previous) {
        if (previous.fingerprint !== fingerprint) throw new ConflictException('Idempotency key conflict');
        return previous.response;
      }

      const lockedProducts = await tx<LockedProductRow[]>`
        SELECT p.id, p.name_ar, p.price, p.stock, p.is_active
        FROM marketplace.products p
        LEFT JOIN marketplace.sellers s ON s.id = p.seller_id
        WHERE p.id = ANY(${sortedProductIds}) AND (p.seller_id IS NULL OR s.status = 'active')
        ORDER BY p.id ASC
        FOR UPDATE OF p
      `;

      if (lockedProducts.length !== sortedProductIds.length) {
        throw new NotFoundException('One or more products were not found');
      }

      const productMap = new Map(lockedProducts.map((p) => [p.id, p]));
      let subtotal = 0;

      for (const productId of sortedProductIds) {
        const product = productMap.get(productId)!;
        const quantity = mergedItems.get(productId)!;

        if (!product.is_active) {
          throw new BadRequestException(
            `Product "${product.name_ar}" is not available`,
          );
        }
        if (product.stock < quantity) {
          throw new ConflictException(
            `Insufficient stock for "${product.name_ar}" (available: ${product.stock})`,
          );
        }
        subtotal = roundCurrency(subtotal + Number(product.price) * quantity);
      }

      let discountAmount = 0;
      let appliedCouponId: string | null = null;
      if (couponCode) {
        const couponCheck = await this.coupons.validateForSubtotal(
          couponCode,
          subtotal,
          tx,
          true,
        );
        discountAmount = couponCheck.discountAmount;
        appliedCouponId = couponCheck.coupon.id;
      }

      const totalAmount = roundCurrency(Math.max(0, subtotal - discountAmount));
      const initialOrderStatus: OrderStatus =
        paymentMethod === 'wallet' || totalAmount === 0 ? 'paid' : 'pending';

      const [order] = await tx<OrderRow[]>`
        INSERT INTO marketplace.orders (
          customer_id,
          status,
          total_amount,
          currency
        )
        VALUES (${userId}, ${initialOrderStatus}, ${totalAmount}, 'SAR')
        RETURNING id, order_number::text AS order_number, customer_id, status, total_amount, currency, created_at, updated_at
      `;

      const orderItems: Record<string, unknown>[] = [];
      for (const productId of sortedProductIds) {
        const product = productMap.get(productId)!;
        const quantity = mergedItems.get(productId)!;
        const unitPrice = roundCurrency(Number(product.price));

        await tx`
          UPDATE marketplace.products
          SET stock = stock - ${quantity}
          WHERE id = ${productId}
        `;

        const [insertedItem] = await tx`
          INSERT INTO marketplace.order_items (
            order_id,
            product_id,
            product_name,
            quantity,
            unit_price
          )
          VALUES (
            ${order.id},
            ${productId},
            ${product.name_ar},
            ${quantity},
            ${unitPrice}
          )
          RETURNING *
        `;
        orderItems.push(insertedItem);
      }

      if (appliedCouponId && discountAmount > 0) {
        await tx`
          UPDATE marketplace.coupons
          SET used_count = used_count + 1
          WHERE id = ${appliedCouponId}
        `;
        await tx`
          INSERT INTO marketplace.coupon_usage (
            coupon_id,
            user_id,
            order_id,
            discount_amount
          )
          VALUES (
            ${appliedCouponId},
            ${userId},
            ${order.id},
            ${discountAmount}
          )
        `;
      }

      let paymentRecord: Record<string, unknown> | null = null;
      if (totalAmount > 0) {
        if (paymentMethod === 'wallet') {
          await this.wallet.applyTransaction(tx, {
            userId,
            direction: 'debit',
            transactionType: 'purchase',
            amount: totalAmount,
            idempotencyKey: `order-pay-${userId}-${idempotencyKey}`,
            orderId: order.id,
            description: `دفع الطلب رقم #${order.order_number}`,
          });
        }

        const [payment] = await tx`
          INSERT INTO marketplace.payments (
            order_id,
            amount,
            currency,
            payment_method,
            provider,
            provider_reference,
            status,
            paid_at
          )
          VALUES (
            ${order.id},
            ${totalAmount},
            'SAR',
            ${paymentMethod},
            ${paymentMethod === 'wallet' ? 'souqak_wallet' : paymentMethod === 'card' ? 'card_gateway' : 'cash_on_delivery'},
            ${paymentMethod === 'wallet' ? `wallet-${order.id}` : `ref-${order.id}`},
            ${paymentMethod === 'wallet' ? 'successful' : 'pending'},
            ${paymentMethod === 'wallet' ? new Date().toISOString() : null}
          )
          RETURNING *
        `;
        paymentRecord = payment;
      }

      if (initialOrderStatus === 'paid') {
        const earnedPoints = Math.floor(totalAmount / 10);
        if (earnedPoints > 0) {
          await this.rewards.addPoints(tx, {
            userId,
            points: earnedPoints,
            idempotencyKey: `earn-order-${order.id}`,
            orderId: order.id,
            description: `نقاط مكافأة للطلب #${order.order_number}`,
          });
        }
      }

      await this.notifications.createNotification(
        {
          userId,
          title:
            initialOrderStatus === 'paid'
              ? `تم تأكيد ودفع طلبك #${order.order_number}`
              : `تم إنشاء طلبك #${order.order_number}`,
          message: `إجمالي الطلب: ${totalAmount.toFixed(2)} ر.س`,
          notificationType: 'order',
        },
        tx,
      );

      const response = { order, items: orderItems, payment: paymentRecord, discountAmount, subtotal };
      await tx`INSERT INTO marketplace.order_requests (customer_id, request_key, fingerprint, response)
        VALUES (${userId}, ${idempotencyKey}, ${fingerprint}, ${JSON.stringify(response)}::jsonb)`;
      return response;
    });
  }

  async listMine(userId: string, pageRaw?: string, limitRaw?: string) {
    const { page, limit, offset } = parsePagination(pageRaw, limitRaw);
    const orders = await this.db.sql<OrderRow[]>`
      SELECT id, order_number::text AS order_number, customer_id, status, total_amount, currency, created_at, updated_at
      FROM marketplace.orders
      WHERE customer_id = ${userId}
      ORDER BY created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const [{ count }] = await this.db.sql<{ count: string }[]>`
      SELECT COUNT(*)::text AS count
      FROM marketplace.orders
      WHERE customer_id = ${userId}
    `;

    return {
      items: orders,
      pagination: { page, limit, total: Number(count) },
    };
  }

  async getById(userId: string, id: string) {
    const orderId = requireUuid(id, 'orderId');
    const [order] = await this.db.sql<OrderRow[]>`
      SELECT id, order_number::text AS order_number, customer_id, status, total_amount, currency, created_at, updated_at
      FROM marketplace.orders
      WHERE id = ${orderId}
      LIMIT 1
    `;
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (order.customer_id !== userId) {
      throw new ForbiddenException('You can only access your own orders');
    }

    const items = await this.db.sql`
      SELECT * FROM marketplace.order_items WHERE order_id = ${orderId} ORDER BY created_at ASC
    `;
    const payments = await this.db.sql`
      SELECT * FROM marketplace.payments WHERE order_id = ${orderId} ORDER BY created_at DESC
    `;
    const [couponUsage] = await this.db.sql`
      SELECT cu.*, c.code
      FROM marketplace.coupon_usage cu
      JOIN marketplace.coupons c ON c.id = cu.coupon_id
      WHERE cu.order_id = ${orderId}
      LIMIT 1
    `;

    return {
      order,
      items,
      payments,
      couponUsage: couponUsage ?? null,
    };
  }

  async cancel(userId: string, id: string) {
    const orderId = requireUuid(id, 'orderId');

    return this.db.transaction(async (tx) => {
      const [order] = await tx<OrderRow[]>`
        SELECT id, order_number::text AS order_number, customer_id, status, total_amount, currency, created_at, updated_at
        FROM marketplace.orders
        WHERE id = ${orderId}
        FOR UPDATE
      `;
      if (!order) {
        throw new NotFoundException('Order not found');
      }
      if (order.customer_id !== userId) {
        throw new ForbiddenException('You can only cancel your own orders');
      }
      if (order.status !== 'pending' && order.status !== 'paid') {
        throw new BadRequestException(
          `Cannot cancel order in status "${order.status}"`,
        );
      }

      if (order.status === 'paid' && Number(order.total_amount) > 0) {
        const [verified] = await tx<{ id: string }[]>`
          SELECT p.id FROM marketplace.payments p
          JOIN marketplace.wallet_transactions w ON w.order_id = p.order_id
          JOIN marketplace.wallets wa ON wa.id = w.wallet_id
          WHERE p.order_id = ${orderId} AND p.status = 'successful'
            AND p.payment_method = 'wallet' AND p.amount = ${order.total_amount}
            AND w.direction = 'debit' AND w.transaction_type = 'purchase'
            AND w.amount = p.amount AND wa.user_id = ${userId}
          LIMIT 1
        `;
        if (!verified) throw new BadRequestException('Refund requires verified wallet payment');
        const earnedPoints = Math.floor(Number(order.total_amount) / 10);
        if (earnedPoints > 0) {
          await this.rewards.addPoints(tx, { userId, points: -earnedPoints,
            idempotencyKey: `reverse-order-${order.id}`, orderId: order.id,
            description: 'Reverse cancelled order rewards' });
        }
      }
      const items = await tx<{ product_id: string; quantity: number }[]>`
        SELECT product_id, quantity
        FROM marketplace.order_items
        WHERE order_id = ${orderId}
      `;
      for (const item of items) {
        await tx`
          UPDATE marketplace.products
          SET stock = stock + ${item.quantity}
          WHERE id = ${item.product_id}
        `;
      }

      const nextStatus: OrderStatus =
        order.status === 'paid' ? 'refunded' : 'cancelled';

      if (order.status === 'paid' && Number(order.total_amount) > 0) {
        await this.wallet.applyTransaction(tx, {
          userId,
          direction: 'credit',
          transactionType: 'refund',
          amount: Number(order.total_amount),
          idempotencyKey: `refund-order-${order.id}`,
          orderId: order.id,
          description: `استرداد قيمة الطلب #${order.order_number}`,
        });

        await tx`
          UPDATE marketplace.payments
          SET status = 'refunded'
          WHERE order_id = ${order.id} AND status = 'successful'
        `;
      } else {
        await tx`
          UPDATE marketplace.payments
          SET status = 'failed'
          WHERE order_id = ${order.id} AND status = 'pending'
        `;
      }

      const [updated] = await tx<OrderRow[]>`
        UPDATE marketplace.orders
        SET status = ${nextStatus}, updated_at = NOW()
        WHERE id = ${order.id}
        RETURNING id, order_number::text AS order_number, customer_id, status, total_amount, currency, created_at, updated_at
      `;

      await this.notifications.createNotification(
        {
          userId,
          title: `تم ${nextStatus === 'refunded' ? 'إلغاء واسترداد' : 'إلغاء'} الطلب #${order.order_number}`,
          message:
            nextStatus === 'refunded'
              ? `تم إعادة مبلغ ${order.total_amount} ر.س إلى محفظتك.`
              : 'تم إلغاء الطلب وإرجاع المخزون.',
          notificationType: 'order',
        },
        tx,
      );

      return updated;
    });
  }
}
