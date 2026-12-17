import { BadRequestException } from '@nestjs/common';
import type { DatabaseService } from '../database/database.service';
import { CouponsService } from './coupons.service';

describe('CouponsService', () => {
  it('calculates percentage discount capped by max_discount', async () => {
    const mockDb = {
      sql: async () => [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          code: 'SOUQAK20',
          discount_type: 'percentage',
          discount_value: '20',
          min_order_amount: '100',
          max_discount: '50',
          usage_limit: 10,
          used_count: 2,
          starts_at: new Date(Date.now() - 60_000).toISOString(),
          expires_at: new Date(Date.now() + 60_000).toISOString(),
          is_active: true,
          created_at: new Date().toISOString(),
        },
      ],
    } as unknown as DatabaseService;

    const service = new CouponsService(mockDb);
    const result = await service.validateForSubtotal('souqak20', 500);
    expect(result.discountAmount).toBe(50);
  });

  it('rejects orders below min_order_amount', async () => {
    const mockDb = {
      sql: async () => [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          code: 'MIN200',
          discount_type: 'fixed',
          discount_value: '25',
          min_order_amount: '200',
          max_discount: null,
          usage_limit: null,
          used_count: 0,
          starts_at: new Date(Date.now() - 60_000).toISOString(),
          expires_at: null,
          is_active: true,
          created_at: new Date().toISOString(),
        },
      ],
    } as unknown as DatabaseService;

    const service = new CouponsService(mockDb);
    await expect(service.validateForSubtotal('MIN200', 100)).rejects.toThrow(
      BadRequestException,
    );
  });
});
