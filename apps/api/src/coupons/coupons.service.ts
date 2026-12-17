import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService, type SqlClient } from '../database/database.service';
import {
  assertRecord,
  requireEnum,
  requireNonEmptyString,
  requireNumber,
  requireUuid,
  roundCurrency,
} from '../common/validation';

export interface CouponRow {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: string;
  min_order_amount: string;
  max_discount: string | null;
  usage_limit: number | null;
  used_count: number;
  starts_at: string;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

@Injectable()
export class CouponsService {
  constructor(private readonly db: DatabaseService) {}

  async listAll() {
    return this.db.sql<CouponRow[]>`
      SELECT * FROM marketplace.coupons
      ORDER BY created_at DESC
    `;
  }

  async create(body: unknown) {
    const payload = assertRecord(body);
    const code = requireNonEmptyString(payload.code, 'code', 50).toUpperCase();
    const discountType = requireEnum(
      payload.discountType ?? payload.discount_type,
      ['percentage', 'fixed'] as const,
      'discountType',
    );
    const discountValue = requireNumber(
      payload.discountValue ?? payload.discount_value,
      'discountValue',
      {
        min: 0.01,
        max: discountType === 'percentage' ? 100 : undefined,
      },
    );
    const minOrderAmount = requireNumber(
      payload.minOrderAmount ?? payload.min_order_amount ?? 0,
      'minOrderAmount',
      { min: 0 },
    );
    const maxDiscountRaw = payload.maxDiscount ?? payload.max_discount;
    const maxDiscount =
      maxDiscountRaw !== undefined && maxDiscountRaw !== null
        ? requireNumber(maxDiscountRaw, 'maxDiscount', { min: 0.01 })
        : null;
    const usageLimitRaw = payload.usageLimit ?? payload.usage_limit;
    const usageLimit =
      usageLimitRaw !== undefined && usageLimitRaw !== null
        ? requireNumber(usageLimitRaw, 'usageLimit', { min: 1, integer: true })
        : null;
    const expiresAt =
      typeof (payload.expiresAt ?? payload.expires_at) === 'string'
        ? String(payload.expiresAt ?? payload.expires_at)
        : null;
    const isActive =
      typeof payload.isActive === 'boolean' ? payload.isActive : true;

    const existing = await this.db.sql<{ id: string }[]>`
      SELECT id FROM marketplace.coupons WHERE code = ${code} LIMIT 1
    `;
    if (existing.length > 0) {
      throw new ConflictException('Coupon code already exists');
    }

    const [created] = await this.db.sql<CouponRow[]>`
      INSERT INTO marketplace.coupons (
        code,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount,
        usage_limit,
        expires_at,
        is_active
      )
      VALUES (
        ${code},
        ${discountType},
        ${discountValue},
        ${minOrderAmount},
        ${maxDiscount},
        ${usageLimit},
        ${expiresAt},
        ${isActive}
      )
      RETURNING *
    `;
    return created;
  }

  async update(id: string, body: unknown) {
    const couponId = requireUuid(id, 'couponId');
    const payload = assertRecord(body);
    const isActive =
      typeof payload.isActive === 'boolean'
        ? payload.isActive
        : typeof payload.is_active === 'boolean'
          ? payload.is_active
          : null;
    const usageLimitRaw = payload.usageLimit ?? payload.usage_limit;
    const usageLimit =
      usageLimitRaw !== undefined && usageLimitRaw !== null
        ? requireNumber(usageLimitRaw, 'usageLimit', { min: 1, integer: true })
        : null;

    const [updated] = await this.db.sql<CouponRow[]>`
      UPDATE marketplace.coupons
      SET
        is_active = COALESCE(${isActive}, is_active),
        usage_limit = COALESCE(${usageLimit}, usage_limit)
      WHERE id = ${couponId}
      RETURNING *
    `;
    if (!updated) {
      throw new NotFoundException('Coupon not found');
    }
    return updated;
  }

  async validateForSubtotal(
    codeRaw: string,
    subtotal: number,
    client: SqlClient = this.db.sql,
    lockRow = false,
  ): Promise<{ coupon: CouponRow; discountAmount: number }> {
    const code = requireNonEmptyString(codeRaw, 'code', 50).toUpperCase();

    const [coupon] = lockRow
      ? await client<CouponRow[]>`
          SELECT * FROM marketplace.coupons WHERE code = ${code} FOR UPDATE
        `
      : await client<CouponRow[]>`
          SELECT * FROM marketplace.coupons WHERE code = ${code} LIMIT 1
        `;

    if (!coupon || !coupon.is_active) {
      throw new BadRequestException('Invalid or inactive coupon');
    }

    const now = Date.now();
    if (new Date(coupon.starts_at).getTime() > now) {
      throw new BadRequestException('Coupon is not active yet');
    }
    if (coupon.expires_at && new Date(coupon.expires_at).getTime() <= now) {
      throw new BadRequestException('Coupon has expired');
    }
    if (
      coupon.usage_limit !== null &&
      coupon.used_count >= coupon.usage_limit
    ) {
      throw new BadRequestException('Coupon usage limit reached');
    }

    const minOrder = Number(coupon.min_order_amount);
    if (subtotal < minOrder) {
      throw new BadRequestException(
        `Order subtotal must be at least ${minOrder} SAR for this coupon`,
      );
    }

    const discountValue = Number(coupon.discount_value);
    let discountAmount =
      coupon.discount_type === 'percentage'
        ? roundCurrency((subtotal * discountValue) / 100)
        : roundCurrency(discountValue);

    if (coupon.max_discount !== null) {
      discountAmount = Math.min(discountAmount, Number(coupon.max_discount));
    }

    discountAmount = roundCurrency(Math.min(discountAmount, subtotal));
    if (discountAmount <= 0) {
      throw new BadRequestException('Coupon provides zero discount');
    }

    return { coupon, discountAmount };
  }
}
