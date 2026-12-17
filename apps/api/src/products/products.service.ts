import {
  BadRequestException,
  ServiceUnavailableException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { imageFormat } from './image-format';
import { DatabaseService } from '../database/database.service';
import { SellersService } from '../sellers/sellers.service';
import {
  assertRecord,
  optionalString,
  optionalUuid,
  parsePagination,
  requireNonEmptyString,
  requireNumber,
  requireUuid,
} from '../common/validation';

export interface ProductRow {
  id: string;
  seller_id: string | null;
  category_id: string | null;
  name_ar: string;
  name_en: string | null;
  description: string | null;
  price: string;
  currency: string;
  stock: number;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly sellers: SellersService,
  ) {}

  async uploadImage(userId: string, file?: { buffer: Buffer; mimetype: string }) {
    const seller = await this.sellers.requireActiveSeller(userId);
    if (!file?.buffer?.length || file.buffer.length > 3*1024*1024) throw new BadRequestException('Image must be between 1 byte and 3 MB');
    const format = imageFormat(file.buffer);
    if (!format || format.mime !== file.mimetype) throw new BadRequestException('Invalid image format');
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new ServiceUnavailableException('Image storage is not configured');
    const client = createClient(url, key, {auth:{persistSession:false, autoRefreshToken:false}});
    const bucket = client.storage.from('product-images');
    const path = `${seller.id}/${randomUUID()}.${format.extension}`;
    const { error } = await bucket.upload(path, file.buffer, {contentType:format.mime, upsert:false});
    if (error) throw new ServiceUnavailableException('Image storage upload failed');
    return {url:bucket.getPublicUrl(path).data.publicUrl};
  }

  async list(query: {
    q?: string;
    categoryId?: string;
    categorySlug?: string;
    sellerId?: string;
    minPrice?: string;
    maxPrice?: string;
    sort?: string;
    page?: string;
    limit?: string;
  }) {
    const { page, limit, offset } = parsePagination(query.page, query.limit);
    const searchPattern = query.q?.trim() ? `%${query.q.trim()}%` : null;
    const categoryId = optionalUuid(query.categoryId, 'categoryId');
    const sellerId = optionalUuid(query.sellerId, 'sellerId');
    const categorySlug = query.categorySlug?.trim() || null;

    const minPrice =
      query.minPrice !== undefined && query.minPrice !== ''
        ? requireNumber(query.minPrice, 'minPrice', { min: 0 })
        : null;
    const maxPrice =
      query.maxPrice !== undefined && query.maxPrice !== ''
        ? requireNumber(query.maxPrice, 'maxPrice', { min: 0 })
        : null;

    const sql = this.db.sql;
    const orderClause =
      query.sort === 'price_asc'
        ? sql`p.price ASC, p.created_at DESC`
        : query.sort === 'price_desc'
          ? sql`p.price DESC, p.created_at DESC`
          : sql`p.created_at DESC`;

    const items = await sql`
      SELECT
        p.*,
        c.name_ar AS category_name_ar,
        c.name_en AS category_name_en,
        c.slug AS category_slug,
        s.store_name AS seller_store_name
      FROM marketplace.products p
      LEFT JOIN marketplace.categories c ON c.id = p.category_id
      LEFT JOIN marketplace.sellers s ON s.id = p.seller_id
      WHERE p.is_active = TRUE
        AND (p.seller_id IS NULL OR s.status = 'active')
        ${searchPattern ? sql`AND (p.name_ar ILIKE ${searchPattern} OR p.name_en ILIKE ${searchPattern} OR p.description ILIKE ${searchPattern})` : sql``}
        ${categoryId ? sql`AND (p.category_id = ${categoryId} OR c.parent_id = ${categoryId})` : sql``}
        ${categorySlug ? sql`AND (c.slug = ${categorySlug} OR c.parent_id IN (SELECT id FROM marketplace.categories WHERE slug = ${categorySlug}))` : sql``}
        ${sellerId ? sql`AND p.seller_id = ${sellerId}` : sql``}
        ${minPrice !== null ? sql`AND p.price >= ${minPrice}` : sql``}
        ${maxPrice !== null ? sql`AND p.price <= ${maxPrice}` : sql``}
      ORDER BY ${orderClause}
      LIMIT ${limit} OFFSET ${offset}
    `;

    const [{ count }] = await sql<{ count: string }[]>`
      SELECT COUNT(*)::text AS count
      FROM marketplace.products p
      LEFT JOIN marketplace.categories c ON c.id = p.category_id
      LEFT JOIN marketplace.sellers s ON s.id = p.seller_id
      WHERE p.is_active = TRUE
        AND (p.seller_id IS NULL OR s.status = 'active')
        ${searchPattern ? sql`AND (p.name_ar ILIKE ${searchPattern} OR p.name_en ILIKE ${searchPattern} OR p.description ILIKE ${searchPattern})` : sql``}
        ${categoryId ? sql`AND (p.category_id = ${categoryId} OR c.parent_id = ${categoryId})` : sql``}
        ${categorySlug ? sql`AND (c.slug = ${categorySlug} OR c.parent_id IN (SELECT id FROM marketplace.categories WHERE slug = ${categorySlug}))` : sql``}
        ${sellerId ? sql`AND p.seller_id = ${sellerId}` : sql``}
        ${minPrice !== null ? sql`AND p.price >= ${minPrice}` : sql``}
        ${maxPrice !== null ? sql`AND p.price <= ${maxPrice}` : sql``}
    `;

    return {
      items,
      pagination: { page, limit, total: Number(count) },
    };
  }

  async getById(id: string) {
    const productId = requireUuid(id, 'productId');
    const [product] = await this.db.sql`
      SELECT
        p.*,
        c.name_ar AS category_name_ar,
        c.name_en AS category_name_en,
        c.slug AS category_slug,
        s.store_name AS seller_store_name
      FROM marketplace.products p
      LEFT JOIN marketplace.categories c ON c.id = p.category_id
      LEFT JOIN marketplace.sellers s ON s.id = p.seller_id
      WHERE p.id = ${productId}
        AND p.is_active = TRUE
        AND (p.seller_id IS NULL OR s.status = 'active')
      LIMIT 1
    `;

    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async create(userId: string, body: unknown) {
    const payload = assertRecord(body);
    const seller = await this.sellers.requireActiveSeller(userId);

    const nameAr = requireNonEmptyString(
      payload.nameAr ?? payload.name_ar,
      'nameAr',
      200,
    );
    const nameEn = optionalString(payload.nameEn ?? payload.name_en, 'nameEn', 200);
    const description = optionalString(payload.description, 'description', 4000);
    const categoryId = optionalUuid(
      payload.categoryId ?? payload.category_id,
      'categoryId',
    );
    const price = requireNumber(payload.price, 'price', { min: 0 });
    const stock = requireNumber(payload.stock ?? 0, 'stock', {
      min: 0,
      integer: true,
    });
    const imageUrl = optionalString(
      payload.imageUrl ?? payload.image_url,
      'imageUrl',
      1000,
    );
    const isActive =
      typeof payload.isActive === 'boolean'
        ? payload.isActive
        : typeof payload.is_active === 'boolean'
          ? payload.is_active
          : true;

    if (categoryId) {
      const [cat] = await this.db.sql<{ id: string }[]>`
        SELECT id FROM marketplace.categories WHERE id = ${categoryId} LIMIT 1
      `;
      if (!cat) {
        throw new BadRequestException('Referenced categoryId does not exist');
      }
    }

    const [created] = await this.db.sql<ProductRow[]>`
      INSERT INTO marketplace.products (
        seller_id,
        category_id,
        name_ar,
        name_en,
        description,
        price,
        currency,
        stock,
        image_url,
        is_active
      )
      VALUES (
        ${seller.id},
        ${categoryId},
        ${nameAr},
        ${nameEn},
        ${description},
        ${price},
        'SAR',
        ${stock},
        ${imageUrl},
        ${isActive}
      )
      RETURNING *
    `;
    return created;
  }

  async update(userId: string, id: string, body: unknown) {
    const productId = requireUuid(id, 'productId');
    const seller = await this.sellers.requireActiveSeller(userId);
    const payload = assertRecord(body);

    const [existing] = await this.db.sql<ProductRow[]>`
      SELECT * FROM marketplace.products WHERE id = ${productId} LIMIT 1
    `;
    if (!existing) {
      throw new NotFoundException('Product not found');
    }
    if (existing.seller_id !== seller.id) {
      throw new ForbiddenException('You can only modify your own products');
    }

    const nameAr = optionalString(payload.nameAr ?? payload.name_ar, 'nameAr', 200);
    const nameEn = optionalString(payload.nameEn ?? payload.name_en, 'nameEn', 200);
    const description = optionalString(payload.description, 'description', 4000);
    const categoryId = optionalUuid(
      payload.categoryId ?? payload.category_id,
      'categoryId',
    );
    const price =
      payload.price !== undefined
        ? requireNumber(payload.price, 'price', { min: 0 })
        : null;
    const stock =
      payload.stock !== undefined
        ? requireNumber(payload.stock, 'stock', { min: 0, integer: true })
        : null;
    const imageUrl = optionalString(
      payload.imageUrl ?? payload.image_url,
      'imageUrl',
      1000,
    );
    const isActive =
      typeof payload.isActive === 'boolean'
        ? payload.isActive
        : typeof payload.is_active === 'boolean'
          ? payload.is_active
          : null;

    const [updated] = await this.db.sql<ProductRow[]>`
      UPDATE marketplace.products
      SET
        name_ar = COALESCE(${nameAr}, name_ar),
        name_en = COALESCE(${nameEn}, name_en),
        description = COALESCE(${description}, description),
        category_id = COALESCE(${categoryId}, category_id),
        price = COALESCE(${price}, price),
        stock = COALESCE(${stock}, stock),
        image_url = COALESCE(${imageUrl}, image_url),
        is_active = COALESCE(${isActive}, is_active)
      WHERE id = ${productId}
      RETURNING *
    `;
    return updated;
  }

  async deactivate(userId: string, id: string) {
    const productId = requireUuid(id, 'productId');
    const seller = await this.sellers.requireActiveSeller(userId);

    const [existing] = await this.db.sql<ProductRow[]>`
      SELECT * FROM marketplace.products WHERE id = ${productId} LIMIT 1
    `;
    if (!existing) {
      throw new NotFoundException('Product not found');
    }
    if (existing.seller_id !== seller.id) {
      throw new ForbiddenException('You can only delete your own products');
    }

    const [updated] = await this.db.sql<ProductRow[]>`
      UPDATE marketplace.products
      SET is_active = FALSE
      WHERE id = ${productId}
      RETURNING *
    `;
    return updated;
  }
}
