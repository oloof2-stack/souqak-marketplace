import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ProfilesService } from '../profiles/profiles.service';
import {
  assertRecord,
  parsePagination,
  requireNonEmptyString,
  requireUuid,
} from '../common/validation';

export interface SellerRow {
  id: string;
  user_id: string;
  store_name: string;
  status: 'pending' | 'active' | 'suspended';
  created_at: string;
}

@Injectable()
export class SellersService {
  constructor(
    private readonly db: DatabaseService,
    private readonly profiles: ProfilesService,
  ) {}

  async listPublic(pageRaw?: string, limitRaw?: string) {
    const { page, limit, offset } = parsePagination(pageRaw, limitRaw);
    const items = await this.db.sql<SellerRow[]>`
      SELECT id, user_id, store_name, status, created_at
      FROM marketplace.sellers
      WHERE status = 'active'
      ORDER BY created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
    const [{ count }] = await this.db.sql<{ count: string }[]>`
      SELECT COUNT(*)::text AS count
      FROM marketplace.sellers
      WHERE status = 'active'
    `;
    return {
      items,
      pagination: { page, limit, total: Number(count) },
    };
  }

  async getById(id: string) {
    const sellerId = requireUuid(id, 'sellerId');
    const [seller] = await this.db.sql<SellerRow[]>`
      SELECT id, user_id, store_name, status, created_at
      FROM marketplace.sellers
      WHERE id = ${sellerId} AND status = 'active'
      LIMIT 1
    `;
    if (!seller) {
      throw new NotFoundException('Active seller not found');
    }
    return seller;
  }

  async apply(userId: string, body: unknown) {
    const payload = assertRecord(body);
    const storeName = requireNonEmptyString(
      payload.storeName ?? payload.store_name,
      'storeName',
      150,
    );

    await this.profiles.ensureProvisioned(userId);

    const existing = await this.db.sql<SellerRow[]>`
      SELECT id, user_id, store_name, status, created_at
      FROM marketplace.sellers
      WHERE user_id = ${userId}
      LIMIT 1
    `;
    if (existing.length > 0) {
      throw new ConflictException('Seller account already exists for user');
    }

    const [created] = await this.db.sql<SellerRow[]>`
      INSERT INTO marketplace.sellers (user_id, store_name, status)
      VALUES (${userId}, ${storeName}, 'pending')
      RETURNING id, user_id, store_name, status, created_at
    `;
    return created;
  }

  async getMine(userId: string) {
    const [seller] = await this.db.sql<SellerRow[]>`
      SELECT id, user_id, store_name, status, created_at
      FROM marketplace.sellers
      WHERE user_id = ${userId}
      LIMIT 1
    `;
    if (!seller) {
      throw new NotFoundException('Seller profile not found');
    }
    return seller;
  }

  async updateMine(userId: string, body: unknown) {
    const payload = assertRecord(body);
    const storeName = requireNonEmptyString(
      payload.storeName ?? payload.store_name,
      'storeName',
      150,
    );

    const [updated] = await this.db.sql<SellerRow[]>`
      UPDATE marketplace.sellers
      SET store_name = ${storeName}
      WHERE user_id = ${userId}
      RETURNING id, user_id, store_name, status, created_at
    `;
    if (!updated) {
      throw new NotFoundException('Seller profile not found');
    }
    return updated;
  }

  async requireActiveSeller(userId: string): Promise<SellerRow> {
    const seller = await this.getMine(userId);
    if (seller.status !== 'active') {
      throw new ForbiddenException(
        `Seller account must be active (current status: ${seller.status})`,
      );
    }
    return seller;
  }

  async getMyProducts(userId: string, pageRaw?: string, limitRaw?: string) {
    const seller = await this.getMine(userId);
    const { page, limit, offset } = parsePagination(pageRaw, limitRaw);

    const items = await this.db.sql`
      SELECT p.*, c.name_ar AS category_name_ar, c.name_en AS category_name_en
      FROM marketplace.products p
      LEFT JOIN marketplace.categories c ON c.id = p.category_id
      WHERE p.seller_id = ${seller.id}
      ORDER BY p.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
    const [{ count }] = await this.db.sql<{ count: string }[]>`
      SELECT COUNT(*)::text AS count
      FROM marketplace.products
      WHERE seller_id = ${seller.id}
    `;

    return {
      seller,
      items,
      pagination: { page, limit, total: Number(count) },
    };
  }
}
