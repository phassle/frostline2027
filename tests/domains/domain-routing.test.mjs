import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';
import { ALIAS, HOSTS, PRIMARY, WORKERS, at, binding, db, go, origin,
  pending, requests, session, setReadyMode, waitReadyRequest, worker } from './domain-fixture.mjs';

test('assembled Worker keeps /ready primary-only and assets and relay same-origin', async () => {
  const env = { DB: binding(db) };
  const fetchWorker = (host, path, init) => worker.fetch(new Request(origin(host) + path, init), env);
  for (const host of HOSTS) {
    const ready = await fetchWorker(host, '/ready');
    assert.equal(ready.status, host === PRIMARY ? 200 : 404);
    if (host === PRIMARY) {
      assert.equal(await ready.text(), 'Frostline 2027');
      assert.equal(ready.headers.get('access-control-allow-origin'), '*');
      assert.equal(ready.headers.get('cache-control'), 'no-store');
    }
    const asset = await fetchWorker(host, '/supply.js');
    assert.equal(asset.status, 200);
    assert.match(await asset.text(), /Special delivery/);
    const relay = await fetchWorker(host, '/sync', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'guest', code: 'NOROOM00', token: '00000000-0000-4000-8000-000000000001', input: {} }),
    });
    assert.equal(relay.status, 200);
    // This test uses an empty fresh database, which has not
    // created relay tables yet, which is not the same as a routing failure.
    assert(['World unavailable', 'Invalid room code'].includes((await relay.json()).error));
  }
});

test('primary opens gameplay and delivery without probing itself', async () => {
  await session(async page => {
    const before = requests.length;
    await go(page, origin(PRIMARY) + '/');
    await at(page, origin(PRIMARY) + '/');
    await go(page, origin(PRIMARY) + '/?delivery=1');
    await at(page, origin(PRIMARY) + '/?delivery=1', true);
    assert(!requests.slice(before).some(r => r.path === '/ready'));
  });
});

for (const host of [ALIAS, WORKERS]) {
  test(host + ' forwards both entry paths, preserving query and fragment', async () => {
    await session(async page => {
      for (const [suffix, delivery] of [['/?from=alias#lobby', false], ['/index.html?delivery=1&from=alias#replay', true]]) {
        const before = requests.length;
        await go(page, origin(host) + suffix);
        await at(page, origin(PRIMARY) + suffix, delivery);
        await waitReadyRequest(before);
      }
    });
  });
}

for (const [host,mode,suffix,delivery] of [
  [ALIAS,'unavailable','/?from=fallback',false],
  [WORKERS,'wrong-body','/?delivery=1#view',true],
  [ALIAS,'transport','/index.html?delivery=1#view',true],
  [WORKERS,'pending','/index.html?from=timeout',false],
]) {
  test(host + ' stays put on ' + mode, async () => {
    await session(async page => {
      setReadyMode(mode);
      const before = requests.length, url = origin(host) + suffix;
      await go(page, url);
      await at(page, url, delivery);
      const request = await waitReadyRequest(before);
      if (mode === 'pending') {
        for (let i = 0; i < 75 && !request.closed; i++) await delay(40);
        assert(request.closed, 'Deadline should abort the pending readiness request');
      } else {
        await delay(200);
      }
      assert.equal(page.url(), url);
      assert(!requests.slice(before).some(r => r.host === PRIMARY && r.path !== '/ready'));
    });
  });
}

for (const [host,input] of [[ALIAS,'pointer'],[WORKERS,'keyboard']]) {
  test(host + ' cancels forwarding when the player starts using the page (' + input + ')', async () => {
    await session(async page => {
      setReadyMode('pending');
      const before = requests.length, url = origin(host) + '/';
      await go(page, url);
      await at(page, url);
      await waitReadyRequest(before);
      if (input === 'pointer') await page.click('#skip');
      else await page.keyboard.press('Shift');
      // Release a successful readiness response if the connection is still open.
      for (const request of pending.keys()) await request.respond({ status: 200,
        headers: { 'Access-Control-Allow-Origin': '*' }, body: 'Frostline 2027',
      }).catch(() => {});
      await delay(400);
      assert.equal(page.url(), url);
      assert(!requests.slice(before).some(r => r.host === PRIMARY && r.path !== '/ready'));
    });
  });
}
