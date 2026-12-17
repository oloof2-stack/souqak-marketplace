import { BadRequestException } from '@nestjs/common';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function assertRecord(
  value: unknown,
  message = 'Request body must be an object',
): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new BadRequestException(message);
  }
  return value as Record<string, unknown>;
}

export function requireUuid(value: unknown, field = 'id'): string {
  if (typeof value !== 'string' || !UUID_REGEX.test(value.trim())) {
    throw new BadRequestException(`Valid UUID required for ${field}`);
  }
  return value.trim();
}

export function optionalUuid(
  value: unknown,
  field = 'id',
): string | null {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  return requireUuid(value, field);
}

export function requireNonEmptyString(
  value: unknown,
  field: string,
  maxLength = 500,
): string {
  if (typeof value !== 'string') {
    throw new BadRequestException(`${field} must be a string`);
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) {
    throw new BadRequestException(
      `${field} must be between 1 and ${maxLength} characters`,
    );
  }
  return trimmed;
}

export function optionalString(
  value: unknown,
  field: string,
  maxLength = 2000,
): string | null {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  return requireNonEmptyString(value, field, maxLength);
}

export function requireNumber(
  value: unknown,
  field: string,
  options: { min?: number; max?: number; integer?: boolean } = {},
): number {
  const num =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : Number.NaN;

  if (!Number.isFinite(num)) {
    throw new BadRequestException(`${field} must be a valid number`);
  }
  if (options.integer && !Number.isInteger(num)) {
    throw new BadRequestException(`${field} must be an integer`);
  }
  if (options.min !== undefined && num < options.min) {
    throw new BadRequestException(
      `${field} must be at least ${options.min}`,
    );
  }
  if (options.max !== undefined && num > options.max) {
    throw new BadRequestException(
      `${field} must be at most ${options.max}`,
    );
  }
  return num;
}

export function requireEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw new BadRequestException(
      `${field} must be one of: ${allowed.join(', ')}`,
    );
  }
  return value as T;
}

export function parsePagination(
  pageRaw?: string,
  limitRaw?: string,
): { page: number; limit: number; offset: number } {
  const page = pageRaw ? Math.max(1, Number.parseInt(pageRaw, 10) || 1) : 1;
  const limit = limitRaw
    ? Math.min(100, Math.max(1, Number.parseInt(limitRaw, 10) || 20))
    : 20;
  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
