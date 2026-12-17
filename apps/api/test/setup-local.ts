import { resolve } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { assertLocalTestEnvironment } from './local-guard';

const envPath = resolve(process.cwd(), '.env.test');

if (!existsSync(envPath)) {
  throw new Error('SECURITY: Missing .env.test file');
}

for (const key of [
  'DATABASE_URL',
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'PASSWORD_RESET_URL',
  'PORT',
  'CORS_ORIGIN',
]) {
  delete process.env[key];
}

const content = readFileSync(envPath, 'utf8');

for (const line of content.split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=(.*)$/);

  if (match && ['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'PASSWORD_RESET_URL', 'PORT', 'CORS_ORIGIN'].includes(match[1])) {
    process.env[match[1]] = match[2].trim().replace(/^(["'])(.*)\1$/, '$2');
  }
}

process.env.NODE_ENV = 'test';

assertLocalTestEnvironment();

if (!process.env.SUPABASE_ANON_KEY ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('SECURITY: Missing local Supabase keys');
}

console.log('SECURITY: Local test environment verified');