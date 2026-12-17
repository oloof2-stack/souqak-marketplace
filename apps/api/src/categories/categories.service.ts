import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import {
  assertRecord,
  optionalString,
  optionalUuid,
  requireNonEmptyString,
  requireUuid,
} from '../common/validation';

export interface CategoryRow {
  id: string;
  name_ar: string;
  name_en: string | null;
  slug: string;
  parent_id: string | null;
  is_active: boolean;
  created_at: string;
}

@Injectable()
export class CategoriesService {
  constructor(private readonly db: DatabaseService) {}

  async list(includeInactive = false) {
    if (includeInactive) {
      return this.db.sql<CategoryRow[]>`
        SELECT id, name_ar, name_en, slug, parent_id, is_active, created_at
        FROM marketplace.categories
        ORDER BY created_at ASC
      `;
    }
    return this.db.sql<CategoryRow[]>`
      SELECT id, name_ar, name_en, slug, parent_id, is_active, created_at
      FROM marketplace.categories
      WHERE is_active = TRUE
      ORDER BY created_at ASC
    `;
  }

  async getBySlug(slug: string) {
    const cleanSlug = requireNonEmptyString(slug, 'slug', 120);
    const [category] = await this.db.sql<CategoryRow[]>`
      SELECT id, name_ar, name_en, slug, parent_id, is_active, created_at
      FROM marketplace.categories
      WHERE slug = ${cleanSlug} AND is_active = TRUE
      LIMIT 1
    `;
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    return category;
  }

  async create(body: unknown) {
    const payload = assertRecord(body);
    const nameAr = requireNonEmptyString(
      payload.nameAr ?? payload.name_ar,
      'nameAr',
      150,
    );
    const nameEn = optionalString(payload.nameEn ?? payload.name_en, 'nameEn', 150);
    const slug = requireNonEmptyString(payload.slug, 'slug', 120)
      .toLowerCase()
      .replace(/\s+/g, '-');
    const isActive =
      typeof payload.isActive === 'boolean' ? payload.isActive : true;

    const parentId = optionalUuid(payload.parentId, 'parentId');
    const existing = await this.db.sql<{ id: string }[]>`
      SELECT id FROM marketplace.categories WHERE slug = ${slug} LIMIT 1
    `;
    if (existing.length > 0) {
      throw new ConflictException('Category slug already exists');
    }

    const [created] = await this.db.sql<CategoryRow[]>`
      INSERT INTO marketplace.categories (name_ar, name_en, slug, parent_id, is_active)
      VALUES (${nameAr}, ${nameEn}, ${slug}, ${parentId}, ${isActive})
      RETURNING id, name_ar, name_en, slug, parent_id, is_active, created_at
    `;
    return created;
  }

  async update(id: string, body: unknown) {
    const categoryId = requireUuid(id, 'categoryId');
    const payload = assertRecord(body);
    const nameAr = optionalString(payload.nameAr ?? payload.name_ar, 'nameAr', 150);
    const nameEn = optionalString(payload.nameEn ?? payload.name_en, 'nameEn', 150);
    const isActive =
      typeof payload.isActive === 'boolean'
        ? payload.isActive
        : typeof payload.is_active === 'boolean'
          ? payload.is_active
          : null;

    const parentId = optionalUuid(payload.parentId, 'parentId');
    const changeParent = Object.prototype.hasOwnProperty.call(payload, 'parentId');
    const [updated] = await this.db.sql<CategoryRow[]>`
      UPDATE marketplace.categories
      SET
        name_ar = COALESCE(${nameAr}, name_ar),
        name_en = COALESCE(${nameEn}, name_en),
        parent_id = CASE WHEN ${changeParent} THEN ${parentId}::uuid ELSE parent_id END,
        is_active = COALESCE(${isActive}, is_active)
      WHERE id = ${categoryId}
      RETURNING id, name_ar, name_en, slug, parent_id, is_active, created_at
    `;
    if (!updated) {
      throw new NotFoundException('Category not found');
    }
    return updated;
  }
}
