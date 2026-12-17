import { verifyApi } from './local-runtime.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const base = 'http://127.0.0.1:3002';

test('API availability', async () => {
  await verifyApi();
  const response = await fetch(base, {redirect:'error'});
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'Hello World!');
});

test('API database health', async () => {
  const response = await fetch(base + '/health', {redirect:'error'});
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.database, 'connected');
});

for (const path of ['/auth/owner', '/wallet', '/orders']) {
  test('Security protection: ' + path, async () => {
    const response = await fetch(base + path, {redirect:'error'});
    assert.equal(response.status, 401);
  });
}
