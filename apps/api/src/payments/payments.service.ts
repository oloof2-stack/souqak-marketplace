import {
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import {
  requireUuid,
} from '../common/validation';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly db: DatabaseService,
  ) {}

  async listByOrder(userId: string, orderIdRaw: string) {
    const orderId = requireUuid(orderIdRaw, 'orderId');
    const [order] = await this.db.sql<{ id: string; customer_id: string }[]>`
      SELECT id, customer_id FROM marketplace.orders WHERE id = ${orderId} LIMIT 1
    `;
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (order.customer_id !== userId) {
      throw new ForbiddenException('Access denied');
    }

    return this.db.sql`
      SELECT * FROM marketplace.payments WHERE order_id = ${orderId} ORDER BY created_at DESC
    `;
  }

  async confirmOrderPayment(_userId: string, _orderIdRaw: string, _body: unknown): Promise<never> {
    throw new ServiceUnavailableException('Payment confirmation requires a verified provider event');
  }
}
