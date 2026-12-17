import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Controller('health')
export class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  async check() {
    if (!this.db.isConfigured()) {
      return {
        status: 'ok',
        database: 'not_configured',
        timestamp: new Date().toISOString(),
      };
    }

    try {
      await this.db.sql`SELECT 1 AS ok`;
      return {
        status: 'ok',
        database: 'connected',
        timestamp: new Date().toISOString(),
      };
    } catch {
      return {
        status: 'degraded',
        database: 'error',
        timestamp: new Date().toISOString(),
      };
    }
  }
}
