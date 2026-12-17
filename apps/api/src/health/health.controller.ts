import { Controller, Get, Logger } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);
  constructor(private readonly db: DatabaseService) {}

  @Get()
  async check() {
    if (!this.db.isConfigured()) {
      return {
        status: 'degraded',
        database: 'not_configured',
        environment: process.env.NODE_ENV === 'test' ? 'test' : 'normal',
        timestamp: new Date().toISOString(),
      };
    }

    try {
      await this.db.sql`SELECT 1 AS ok`;
      return {
        status: 'ok',
        database: 'connected',
        environment: process.env.NODE_ENV === 'test' ? 'test' : 'normal',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      const code = (error as { code?: unknown })?.code;
      this.logger.warn(`Database health failed: ${typeof code === 'string' && /^[A-Z0-9_]+$/.test(code) ? code : error instanceof Error ? error.name : 'unknown'}`);
      return {
        status: 'degraded',
        database: 'error',
        environment: process.env.NODE_ENV === 'test' ? 'test' : 'normal',
        timestamp: new Date().toISOString(),
      };
    }
  }
}
