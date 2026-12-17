import { BadRequestException } from '@nestjs/common';
import {
  assertRecord,
  optionalUuid,
  parsePagination,
  requireEnum,
  requireNonEmptyString,
  requireNumber,
  requireUuid,
  roundCurrency,
} from './validation';

describe('Validation helpers', () => {
  it('validates UUIDs and rejects invalid values', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000';
    expect(requireUuid(id)).toBe(id);
    expect(optionalUuid(undefined)).toBeNull();
    expect(() => requireUuid('not-a-uuid')).toThrow(BadRequestException);
  });

  it('validates numbers, integers, and bounds', () => {
    expect(requireNumber('42', 'stock', { min: 0, integer: true })).toBe(42);
    expect(() =>
      requireNumber(3.5, 'stock', { min: 0, integer: true }),
    ).toThrow(BadRequestException);
    expect(() => requireNumber(-1, 'price', { min: 0 })).toThrow(
      BadRequestException,
    );
  });

  it('validates objects, strings, enums, and pagination', () => {
    expect(assertRecord({ ok: true })).toEqual({ ok: true });
    expect(() => assertRecord([])).toThrow(BadRequestException);
    expect(requireNonEmptyString('  سوقك  ', 'name')).toBe('سوقك');
    expect(requireEnum('wallet', ['wallet', 'card'] as const, 'method')).toBe(
      'wallet',
    );
    expect(parsePagination('2', '500')).toEqual({
      page: 2,
      limit: 100,
      offset: 100,
    });
    expect(roundCurrency(19.995)).toBe(20);
  });
});
