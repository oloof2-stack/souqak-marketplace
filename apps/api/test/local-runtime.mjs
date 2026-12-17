import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import assert from 'node:assert/strict';
export function localEnv() {
  const e = parseEnv(readFileSync(new URL('../.env.test', import.meta.url), 'utf8'));
  const check = (value, protocol, port, path) => {
    const u = new URL(value);
    assert.ok(u.protocol === protocol && ['127.0.0.1','localhost'].includes(u.hostname) && u.port === port && u.pathname === path && !u.search && !u.hash, 'SECURITY: non-local endpoint');
    if (protocol === 'http:') assert.ok(!u.username && !u.password);
  };
  check(e.DATABASE_URL,'postgresql:','54322','/postgres');
  check(e.SUPABASE_URL,'http:','54321','/');
  check(e.PASSWORD_RESET_URL,'http:','3003','/');
  assert.equal(e.PORT,'3002'); assert.equal(e.CORS_ORIGIN,'http://localhost:3003');
  assert.ok(e.SUPABASE_ANON_KEY && e.SUPABASE_SERVICE_ROLE_KEY);
  return e;
}
export async function verifyApi() {
  localEnv();
  const r = await fetch('http://127.0.0.1:3002/health',{redirect:'error',signal:AbortSignal.timeout(10000)});
  const b = await r.json();
  assert.equal(b.environment,'test'); assert.equal(b.status,'ok'); assert.equal(b.database,'connected');
}
