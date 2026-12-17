import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly config: ConfigService,
    @Optional() private readonly db?: DatabaseService,
  ) {}

  private getClient() {
    return createClient(
      this.config.getOrThrow<string>('SUPABASE_URL'),
      this.config.getOrThrow<string>('SUPABASE_ANON_KEY'),
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      },
    );
  }

  async register(email: string, password: string) {
    const supabase = this.getClient();

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      throw new BadRequestException('Registration failed');
    }

    if (data.user?.id && this.db?.isConfigured()) {
      await this.db.sql`
        INSERT INTO marketplace.profiles (id)
        VALUES (${data.user.id})
        ON CONFLICT (id) DO NOTHING
      `;
      await this.db.sql`
        INSERT INTO marketplace.wallets (user_id)
        VALUES (${data.user.id})
        ON CONFLICT (user_id) DO NOTHING
      `;
      await this.db.sql`
        INSERT INTO marketplace.reward_points (user_id)
        VALUES (${data.user.id})
        ON CONFLICT (user_id) DO NOTHING
      `;
    }

    return {
      user: data.user,
      session: data.session,
    };
  }

  async login(email: string, password: string) {
    const supabase = this.getClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      user: data.user,
      session: data.session,
    };
  }

  async forgotPassword(email: string) {
    const supabase = this.getClient();

    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: this.config.getOrThrow<string>('PASSWORD_RESET_URL'),
    });

    return {
      message: 'If the account exists, a reset link will be sent.',
    };
  }

  async resetPassword(accessToken: string, password: string) {
    await this.getUser(accessToken);
    const base = this.config.getOrThrow<string>('SUPABASE_URL').replace(/\/+$/, '');
    const response = await fetch(`${base}/auth/v1/user`, {
      method: 'PUT',
      headers: { apikey: this.config.getOrThrow<string>('SUPABASE_ANON_KEY'),
        Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new BadRequestException('Password reset failed');
    return { message: 'Password updated' };
  }

  async getUser(accessToken: string) {
    const supabase = this.getClient();

    const { data, error } = await supabase.auth.getUser(accessToken);

    if (error || !data.user) {
      throw new UnauthorizedException('Invalid session');
    }

    return data.user;
  }

  async getOwner(accessToken: string) {
    const user = await this.getUser(accessToken);

    if (this.db?.isConfigured()) {
      const [row] = await this.db.sql<{ role: string; is_active: boolean }[]>`
        SELECT role, is_active
        FROM marketplace.admin_roles
        WHERE user_id = ${user.id}
          AND role = 'owner'
          AND is_active = TRUE
        LIMIT 1
      `;

      if (!row) {
        throw new ForbiddenException('Owner access required');
      }

      return {
        id: user.id,
        email: user.email,
        role: row.role,
        is_active: row.is_active,
      };
    }

    const supabase = createClient(
      this.config.getOrThrow<string>('SUPABASE_URL'),
      this.config.getOrThrow<string>('SUPABASE_ANON_KEY'),
      {
        global: {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      },
    );

    const { data, error } = await supabase
      .schema('marketplace')
      .from('admin_roles')
      .select('role, is_active')
      .eq('user_id', user.id)
      .eq('role', 'owner')
      .eq('is_active', true)
      .maybeSingle();

    if (error || !data) {
      throw new ForbiddenException('Owner access required');
    }

    return {
      id: user.id,
      email: user.email,
      role: data.role,
      is_active: data.is_active,
    };
  }
}
