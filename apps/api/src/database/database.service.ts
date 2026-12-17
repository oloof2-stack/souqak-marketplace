import {
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import postgres, { type Sql } from 'postgres';

export type SqlClient = Sql<Record<string, unknown>>;

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private client: SqlClient | null = null;

  constructor(private readonly config: ConfigService) {}

  isConfigured(): boolean {
    return Boolean(this.config.get<string>('DATABASE_URL')?.trim());
  }

  get sql(): SqlClient {
    if (!this.client) {
      const databaseUrl = this.config.get<string>('DATABASE_URL')?.trim();
      if (!databaseUrl) {
        throw new ServiceUnavailableException(
          'DATABASE_URL is not configured',
        );
      }

      const isLocal =
        databaseUrl.includes('localhost') ||
        databaseUrl.includes('127.0.0.1');

      this.client = postgres(databaseUrl, {
        ssl: isLocal ? false : 'require',
        max: 10,
        idle_timeout: 20,
        connect_timeout: 10,
      });
    }

    return this.client;
  }

  async transaction<T>(
    callback: (tx: SqlClient) => Promise<T>,
  ): Promise<T> {
    return this.sql.begin(async (tx) => {
      return callback(tx as unknown as SqlClient);
    }) as Promise<T>;
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      await this.client.end({ timeout: 5 });
      this.client = null;
    }
  }
}
