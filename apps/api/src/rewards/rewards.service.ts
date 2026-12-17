import { BadRequestException, Injectable } from '@nestjs/common';
import { DatabaseService, type SqlClient } from '../database/database.service';
import { ProfilesService } from '../profiles/profiles.service';
import { WalletService } from '../wallet/wallet.service';
import {
  assertRecord,
  parsePagination,
  requireNonEmptyString,
  requireNumber,
  roundCurrency,
} from '../common/validation';

const POINTS_PER_SAR = 10;

@Injectable()
export class RewardsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly profiles: ProfilesService,
    private readonly wallet: WalletService,
  ) {}

  async getSummary(userId: string) {
    await this.profiles.ensureProvisioned(userId);
    const [row] = await this.db.sql<{ id: string; user_id: string; points: string; updated_at: string }[]>`
      SELECT id, user_id, points::text AS points, updated_at
      FROM marketplace.reward_points
      WHERE user_id = ${userId}
      LIMIT 1
    `;
    const points = Number(row.points);
    return {
      ...row,
      points,
      estimatedSarValue: roundCurrency(points / POINTS_PER_SAR),
      conversionRate: `${POINTS_PER_SAR} points = 1 SAR`,
    };
  }

  async listTransactions(userId: string, pageRaw?: string, limitRaw?: string) {
    const { page, limit, offset } = parsePagination(pageRaw, limitRaw);
    const items = await this.db.sql`
      SELECT id, user_id, order_id, points::text AS points, idempotency_key, description, created_at
      FROM marketplace.reward_transactions
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
    return { items, pagination: { page, limit } };
  }

  async addPoints(
    tx: SqlClient,
    params: {
      userId: string;
      points: number;
      idempotencyKey: string;
      orderId?: string | null;
      description?: string;
    },
  ) {
    if (!Number.isInteger(params.points) || params.points === 0) {
      return null;
    }

    await this.profiles.ensureProvisioned(params.userId, tx);

    const existing = await tx`
      SELECT id FROM marketplace.reward_transactions
      WHERE idempotency_key = ${params.idempotencyKey}
      LIMIT 1
    `;
    if (existing.length > 0) {
      return null;
    }

    const [current] = await tx<{ points: string }[]>`
      SELECT points::text AS points
      FROM marketplace.reward_points
      WHERE user_id = ${params.userId}
      FOR UPDATE
    `;
    const nextPoints = Number(current.points) + params.points;
    if (nextPoints < 0) {
      throw new BadRequestException('Insufficient reward points');
    }

    await tx`
      UPDATE marketplace.reward_points
      SET points = ${nextPoints}, updated_at = NOW()
      WHERE user_id = ${params.userId}
    `;

    const [entry] = await tx`
      INSERT INTO marketplace.reward_transactions (
        user_id,
        order_id,
        points,
        idempotency_key,
        description
      )
      VALUES (
        ${params.userId},
        ${params.orderId ?? null},
        ${params.points},
        ${params.idempotencyKey},
        ${params.description ?? null}
      )
      RETURNING id, user_id, order_id, points::text AS points, idempotency_key, description, created_at
    `;

    return { points: nextPoints, transaction: entry };
  }

  async redeem(userId: string, body: unknown) {
    const payload = assertRecord(body);
    const points = requireNumber(payload.points, 'points', {
      min: POINTS_PER_SAR,
      integer: true,
    });
    if (points % POINTS_PER_SAR !== 0) {
      throw new BadRequestException(
        `Points to redeem must be a multiple of ${POINTS_PER_SAR}`,
      );
    }

    const idempotencyKey = requireNonEmptyString(
      payload.idempotencyKey ?? payload.idempotency_key ?? `redeem-${userId}-${Date.now()}`,
      'idempotencyKey',
      150,
    );
    const sarAmount = roundCurrency(points / POINTS_PER_SAR);

    return this.db.transaction(async (tx) => {
      const rewardResult = await this.addPoints(tx, {
        userId,
        points: -points,
        idempotencyKey: `reward-${userId}-${idempotencyKey}`,
        description: `استبدال ${points} نقطة برصيد ${sarAmount} ر.س`,
      });

      const walletResult = await this.wallet.applyTransaction(tx, {
        userId,
        direction: 'credit',
        transactionType: 'reward',
        amount: sarAmount,
        idempotencyKey: `wallet-${userId}-${idempotencyKey}`,
        description: `تحويل ${points} نقطة مكافآت إلى المحفظة`,
      });

      return {
        redeemedPoints: points,
        creditedAmount: sarAmount,
        remainingPoints: rewardResult?.points ?? null,
        wallet: walletResult.wallet,
      };
    });
  }
}
