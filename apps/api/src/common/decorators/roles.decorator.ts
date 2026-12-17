import { SetMetadata } from '@nestjs/common';

export const ADMIN_ROLES = [
  'owner',
  'admin',
  'manager',
  'support',
  'finance',
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export const ROLES_KEY = 'roles';
export const Roles = (...roles: AdminRole[]) => SetMetadata(ROLES_KEY, roles);
