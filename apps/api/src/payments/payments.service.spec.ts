import { ServiceUnavailableException } from '@nestjs/common';
import type { DatabaseService } from '../database/database.service';
import { PaymentsService } from './payments.service';

describe('PaymentsService', () => {
  it('rejects client supplied payment confirmation without touching the database', async () => {
    const service = new PaymentsService({} as DatabaseService);
    await expect(service.confirmOrderPayment('user', 'order', { providerReference: 'fake' }))
      .rejects.toThrow(ServiceUnavailableException);
  });
});
