import { localEnv } from './local-runtime.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEnv } from 'node:util';
import { readFileSync } from 'node:fs';
import postgres from 'postgres';

test('Local PostgreSQL connection', async () => {
  const env = localEnv();
  const url = new URL(env.DATABASE_URL);

  assert.ok(
    ['127.0.0.1', 'localhost'].includes(url.hostname),
    'SECURITY: Remote database blocked'
  );

  assert.equal(url.port, '54322');

  const sql = postgres(env.DATABASE_URL, {
    ssl: false,
    max: 1,
    connect_timeout: 10
  });

  try {
    const result = await sql`SELECT 1 AS ok`;
    assert.equal(result[0].ok, 1);
    console.log('DATABASE CONNECTED SUCCESSFULLY');
  } finally {
    await sql.end({ timeout: 5 });
  }
});
