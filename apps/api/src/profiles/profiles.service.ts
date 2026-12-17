import { Injectable } from '@nestjs/common';
import { DatabaseService, type SqlClient } from '../database/database.service';
import { assertRecord, optionalString } from '../common/validation';

export interface ProfileRow {
  id: string;
  full_name: string | null;
  phone: string | null;
  created_at: string;
}

@Injectable()
export class ProfilesService {
  constructor(private readonly db: DatabaseService) {}

  async ensureProvisioned(
    userId: string,
    client: SqlClient = this.db.sql,
  ): Promise<void> {
    await client`
      INSERT INTO marketplace.profiles (id)
      VALUES (${userId})
      ON CONFLICT (id) DO NOTHING
    `;
    await client`
      INSERT INTO marketplace.wallets (user_id)
      VALUES (${userId})
      ON CONFLICT (user_id) DO NOTHING
    `;
    await client`
      INSERT INTO marketplace.reward_points (user_id)
      VALUES (${userId})
      ON CONFLICT (user_id) DO NOTHING
    `;
  }

  async getMyProfile(userId: string, email?: string) {
    await this.ensureProvisioned(userId);

    const [profile] = await this.db.sql<ProfileRow[]>`
      SELECT id, full_name, phone, created_at
      FROM marketplace.profiles
      WHERE id = ${userId}
      LIMIT 1
    `;

    const roles = await this.db.sql<{ role: string }[]>`
      SELECT role
      FROM marketplace.admin_roles
      WHERE user_id = ${userId} AND is_active = TRUE
    `;

    const [seller] = await this.db.sql<
      { id: string; store_name: string; status: string }[]
    >`
      SELECT id, store_name, status
      FROM marketplace.sellers
      WHERE user_id = ${userId}
      LIMIT 1
    `;

    return {
      ...profile,
      email: email ?? null,
      roles: roles.map((r) => r.role),
      seller: seller ?? null,
    };
  }

  async updateMyProfile(userId: string, body: unknown) {
    const payload = assertRecord(body);
    const fullName = optionalString(payload.fullName ?? payload.full_name, 'fullName', 150);
    const phone = optionalString(payload.phone, 'phone', 30);

    await this.ensureProvisioned(userId);

    const [updated] = await this.db.sql<ProfileRow[]>`
      UPDATE marketplace.profiles
      SET
        full_name = COALESCE(${fullName}, full_name),
        phone = COALESCE(${phone}, phone)
      WHERE id = ${userId}
      RETURNING id, full_name, phone, created_at
    `;

    return updated;
  }
}
