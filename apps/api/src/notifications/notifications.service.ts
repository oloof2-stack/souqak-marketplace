import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService, type SqlClient } from '../database/database.service';
import { parsePagination, requireUuid } from '../common/validation';

export interface NotificationRow {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type: string;
  is_read: boolean;
  created_at: string;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly db: DatabaseService) {}

  async createNotification(
    params: {
      userId: string;
      title: string;
      message: string;
      notificationType?: string;
    },
    client: SqlClient = this.db.sql,
  ) {
    const [row] = await client<NotificationRow[]>`
      INSERT INTO marketplace.notifications (
        user_id,
        title,
        message,
        notification_type
      )
      VALUES (
        ${params.userId},
        ${params.title},
        ${params.message},
        ${params.notificationType ?? 'general'}
      )
      RETURNING *
    `;
    return row;
  }

  async listForUser(
    userId: string,
    unreadOnly: boolean,
    pageRaw?: string,
    limitRaw?: string,
  ) {
    const { page, limit, offset } = parsePagination(pageRaw, limitRaw);
    const sql = this.db.sql;

    const items = await sql<NotificationRow[]>`
      SELECT *
      FROM marketplace.notifications
      WHERE user_id = ${userId}
        ${unreadOnly ? sql`AND is_read = FALSE` : sql``}
      ORDER BY created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const [{ unreadCount }] = await sql<{ unreadCount: string }[]>`
      SELECT COUNT(*)::text AS "unreadCount"
      FROM marketplace.notifications
      WHERE user_id = ${userId} AND is_read = FALSE
    `;

    return {
      items,
      unreadCount: Number(unreadCount),
      pagination: { page, limit },
    };
  }

  async markRead(userId: string, id: string) {
    const notificationId = requireUuid(id, 'notificationId');
    const [updated] = await this.db.sql<NotificationRow[]>`
      UPDATE marketplace.notifications
      SET is_read = TRUE
      WHERE id = ${notificationId} AND user_id = ${userId}
      RETURNING *
    `;
    if (!updated) {
      throw new NotFoundException('Notification not found');
    }
    return updated;
  }

  async markAllRead(userId: string) {
    await this.db.sql`
      UPDATE marketplace.notifications
      SET is_read = TRUE
      WHERE user_id = ${userId} AND is_read = FALSE
    `;
    return { updated: true };
  }
}
