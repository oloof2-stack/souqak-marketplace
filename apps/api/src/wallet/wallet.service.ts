import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DatabaseService, type SqlClient } from '../database/database.service';
import { ProfilesService } from '../profiles/profiles.service';
import {
  parsePagination,
  roundCurrency,
} from '../common/validation';

export type WalletTxType =
  | 'deposit'
  | 'purchase'
  | 'refund'
  | 'withdrawal'
  | 'reward'
  | 'adjustment';

export interface WalletRow {
  id: string;
  user_id: string;
  balance: string;
  pending_balance: string;
  currency: string;
  status: 'active' | 'frozen' | 'closed';
  created_at: string;
  updated_at: string;
}

export interface WalletTxRow {
  id: string;
  wallet_id: string;
  order_id: string | null;
  transaction_type: WalletTxType;
  direction: 'credit' | 'debit';
  amount: string;
  balance_before: string;
  balance_after: string;
  reference_number: string;
  idempotency_key: string;
  description: string | null;
  created_at: string;
}

@Injectable()
export class WalletService {
  constructor(
    private readonly db: DatabaseService,
    private readonly profiles: ProfilesService,
  ) {}

  async getMyWallet(userId: string) {
    await this.profiles.ensureProvisioned(userId);
    const [wallet] = await this.db.sql<WalletRow[]>`
      SELECT * FROM marketplace.wallets WHERE user_id = ${userId} LIMIT 1
    `;
    return wallet;
  }

  async listTransactions(userId: string, pageRaw?: string, limitRaw?: string) {
    const wallet = await this.getMyWallet(userId);
    const { page, limit, offset } = parsePagination(pageRaw, limitRaw);

    const items = await this.db.sql<WalletTxRow[]>`
      SELECT *
      FROM marketplace.wallet_transactions
      WHERE wallet_id = ${wallet.id}
      ORDER BY created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
    const [{ count }] = await this.db.sql<{ count: string }[]>`
      SELECT COUNT(*)::text AS count
      FROM marketplace.wallet_transactions
      WHERE wallet_id = ${wallet.id}
    `;

    return {
      wallet,
      items,
      pagination: { page, limit, total: Number(count) },
    };
  }

  async applyTransaction(
    tx: SqlClient,
    params: {
      userId: string;
      direction: 'credit' | 'debit';
      transactionType: WalletTxType;
      amount: number;
      idempotencyKey: string;
      orderId?: string | null;
      description?: string | null;
    },
  ): Promise<{ wallet: WalletRow; transaction: WalletTxRow; idempotent: boolean }> {
    const amount = roundCurrency(params.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Transaction amount must be greater than zero');
    }

    await this.profiles.ensureProvisioned(params.userId, tx);

    const [wallet] = await tx<WalletRow[]>`
      SELECT * FROM marketplace.wallets WHERE user_id = ${params.userId} FOR UPDATE
    `;
    if (!wallet || wallet.status !== 'active') {
      throw new ForbiddenException('Wallet is not active');
    }
    const [existingTx] = await tx<WalletTxRow[]>`
      SELECT * FROM marketplace.wallet_transactions WHERE idempotency_key = ${params.idempotencyKey} LIMIT 1
    `;
    if (existingTx) {
      if (existingTx.wallet_id !== wallet.id || existingTx.direction !== params.direction ||
          existingTx.transaction_type !== params.transactionType || Number(existingTx.amount) !== amount ||
          existingTx.order_id !== (params.orderId ?? null)) {
        throw new BadRequestException('Idempotency key conflict');
      }
      return { wallet, transaction: existingTx, idempotent: true };
    }

    const balanceBefore = roundCurrency(Number(wallet.balance));
    const balanceAfter =
      params.direction === 'credit'
        ? roundCurrency(balanceBefore + amount)
        : roundCurrency(balanceBefore - amount);

    if (balanceAfter < 0) {
      throw new BadRequestException('Insufficient wallet balance');
    }

    const [updatedWallet] = await tx<WalletRow[]>`
      UPDATE marketplace.wallets
      SET balance = ${balanceAfter}, updated_at = NOW()
      WHERE id = ${wallet.id}
      RETURNING *
    `;

    const [transaction] = await tx<WalletTxRow[]>`
      INSERT INTO marketplace.wallet_transactions (
        wallet_id,
        order_id,
        transaction_type,
        direction,
        amount,
        balance_before,
        balance_after,
        idempotency_key,
        description
      )
      VALUES (
        ${wallet.id},
        ${params.orderId ?? null},
        ${params.transactionType},
        ${params.direction},
        ${amount},
        ${balanceBefore},
        ${balanceAfter},
        ${params.idempotencyKey},
        ${params.description ?? null}
      )
      RETURNING *
    `;

    return { wallet: updatedWallet, transaction, idempotent: false };
  }

  async deposit(_userId: string, _body: unknown): Promise<never> {
    throw new ServiceUnavailableException('Wallet funding requires a verified payment provider');
  }

  async withdraw(_userId: string, _body: unknown): Promise<never> {
    throw new ServiceUnavailableException('Wallet withdrawal requires a verified payout provider');
  }
}
