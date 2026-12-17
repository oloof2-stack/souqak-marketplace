import {
  Controller,
  Post,
  Get,
  Body,
  Headers,
  HttpCode,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  @Post('register')
  async register(@Body() body: any) {
    if (
      typeof body?.email !== 'string' ||
      typeof body?.password !== 'string' ||
      body.password.length < 12
    ) {
      throw new BadRequestException(
        'Valid email and password required',
      );
    }

    return this.authService.register(
      body.email.trim(),
      body.password,
    );
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() body: any) {
    if (
      typeof body?.email !== 'string' ||
      typeof body?.password !== 'string'
    ) {
      throw new BadRequestException(
        'Email and password required',
      );
    }

    return this.authService.login(
      body.email.trim(),
      body.password,
    );
  }

  @Post('forgot-password')
  @HttpCode(200)
  async forgotPassword(@Body() body: any) {
    if (
      typeof body?.email !== 'string' ||
      !body.email.includes('@')
    ) {
      throw new BadRequestException(
        'Valid email required',
      );
    }

    return this.authService.forgotPassword(
      body.email.trim(),
    );
  }

  @Post('reset-password')
  @HttpCode(200)
  async resetPassword(@Headers('authorization') authorization: string | undefined, @Body() body: unknown) {
    const token = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
    if (!token) throw new UnauthorizedException('Access token required');
    const password = (body as { password?: unknown } | null)?.password;
    if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
      throw new BadRequestException('Password must contain 12 to 128 characters');
    }
    return this.authService.resetPassword(token, password);
  }

  @Get('me')
  async getUser(
    @Headers('authorization') authorization?: string,
  ) {
    const match = authorization?.match(
      /^Bearer\s+(\S+)$/i,
    );

    if (!match) {
      throw new UnauthorizedException(
        'Access token required',
      );
    }

    return this.authService.getUser(match[1]);
  }


  @Get('owner')
  async getOwner(
    @Headers('authorization') authorization?: string,
  ) {
    const match = authorization?.match(
      /^Bearer\s+(\S+)$/i,
    );

    if (!match) {
      throw new UnauthorizedException(
        'Access token required',
      );
    }

    return this.authService.getOwner(match[1]);
  }
}
