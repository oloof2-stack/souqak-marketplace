import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import type { DatabaseService, SqlClient } from '../database/database.service';
import type { ProfilesService } from '../profiles/profiles.service';
import { WalletService } from './wallet.service';

describe('WalletService', () => {
  const userId = '550e8400-e29b-41d4-a716-446655440001';
  const walletId = '550e8400-e29b-41d4-a716-446655440002';

  const mockProfiles = {
    ensureProvisioned: async () => undefined,
  } as unknown as ProfilesService;

  it('rejects unverified funding and withdrawal without accessing the database', async () => {
    const service = new WalletService({} as DatabaseService, mockProfiles);
    await expect(service.deposit(userId, { amount: 100 })).rejects.toThrow(ServiceUnavailableException);
    await expect(service.withdraw(userId, { amount: 100 })).rejects.toThrow(ServiceUnavailableException);
  });

  it('rejects debit when wallet balance is insufficient', async () => {
    const mockTx = ((strings: TemplateStringsArray) => {
      const sqlText = strings.join(' ');
      if (sqlText.includes('FROM marketplace.wallet_transactions')) {
        return Promise.resolve([]);
      }
      if (sqlText.includes('FROM marketplace.wallets')) {
        return Promise.resolve([
          {
            id: walletId,
            user_id: userId,
            balance: '20.00',
            pending_balance: '0.00',
            currency: 'SAR',
            status: 'active',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ]);
      }
      return Promise.resolve([]);
    }) as unknown as SqlClient;

    const service = new WalletService({} as DatabaseService, mockProfiles);

    await expect(
      service.applyTransaction(mockTx, {
        userId,
        direction: 'debit',
        transactionType: 'purchase',
        amount: 50,
        idempotencyKey: 'test-key-1',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns existing transaction idempotently when key already exists', async () => {
    const existingTx = {
      id: 'tx-1',
      wallet_id: walletId,
      order_id: null,
      transaction_type: 'deposit',
      direction: 'credit',
      amount: '100.00',
      balance_before: '0.00',
      balance_after: '100.00',
      reference_number: 'ref-1',
      idempotency_key: 'dup-key',
      description: 'test',
      created_at: new Date().toISOString(),
    };
    const existingWallet = {
      id: walletId,
      user_id: userId,
      balance: '100.00',
      pending_balance: '0.00',
      currency: 'SAR',
      status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const mockTx = ((strings: TemplateStringsArray) => {
      const sqlText = strings.join(' ');
      if (sqlText.includes('FROM marketplace.wallet_transactions')) {
        return Promise.resolve([existingTx]);
      }
      if (sqlText.includes('FROM marketplace.wallets')) {
        return Promise.resolve([existingWallet]);
      }
      return Promise.resolve([]);
    }) as unknown as SqlClient;

    const service = new WalletService({} as DatabaseService, mockProfiles);
    const result = await service.applyTransaction(mockTx, {
      userId,
      direction: 'credit',
      transactionType: 'deposit',
      amount: 100,
      idempotencyKey: 'dup-key',
    });

    expect(result.idempotent).toBe(true);
    expect(result.transaction.id).toBe('tx-1');
    await expect(service.applyTransaction(mockTx, {
      userId, direction: 'credit', transactionType: 'deposit', amount: 200,
      idempotencyKey: 'dup-key',
    })).rejects.toThrow(BadRequestException);
  });
});
