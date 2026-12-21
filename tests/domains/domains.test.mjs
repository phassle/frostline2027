import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALIAS, PRIMARY, WORKERS, at, go, origin, requests, session, setReadyMode } from './domain-fixture.mjs';

for (const host of [ALIAS, WORKERS]) {
  test(host + ' resumes an existing host world on the same origin after .ai recovers', async () => {
    await session(async page => {
      setReadyMode('unavailable');
      const url = origin(host) + '/';
      await go(page, url);
      await at(page, url);
      await page.click('#skip');
      await page.click('#net');
      await page.click('#newWorld');
      await page.waitForFunction(() => document.getElementById('setup').hidden);
      const room = await page.evaluate(() => JSON.parse(localStorage.frostSave).room);
      assert.match(room, /^[A-F0-9]{16}$/);
      assert(requests.some(r => r.host === host && r.op === 'new'));

      // The room exists in the same fixture D1, but the host key must not
      // migrate to .ai or the other historical origin with the redirect.
      setReadyMode('native');
      await go(page, origin(PRIMARY) + '/');
      await at(page, origin(PRIMARY) + '/');
      assert.equal(await page.evaluate(() => Boolean(localStorage.frostSave)), false);
      await page.click('#skip');
      await page.click('#net');
      assert.equal(await page.$eval('#resumeWorld', el => el.hidden), true);

      const before = requests.length;
      await go(page, url + '?legacy=1');
      await at(page, url + '?legacy=1');
      await page.click('#skip');
      await page.click('#net');
      await page.click('#resumeWorld');
      await page.waitForFunction(code => document.getElementById('setup').hidden &&
        document.getElementById('status').textContent.includes(code), {}, room);
      assert.equal(page.url(), url + '?legacy=1');
      assert(requests.slice(before).some(r => r.host === host && r.op === 'resume'));
      assert(!requests.slice(before).some(r => r.path === '/ready'));
    });
  });
}

const countDirectPeerConnections = page => page.evaluateOnNewDocument(() => {
  window.__testDirectPeerConnections = 0;
  if (typeof window.RTCPeerConnection !== 'function') return;
  window.RTCPeerConnection = new Proxy(window.RTCPeerConnection, {
    construct(target, args, newTarget) {
      window.__testDirectPeerConnections++;
      return Reflect.construct(target, args, newTarget);
    },
  });
});

test('multiplayer room uses the full server code when shared with a guest', { timeout: 90000 }, async () => {
  await session(async host => {
    await countDirectPeerConnections(host);
    const url = origin(PRIMARY) + '/';
    await go(host, url);
    await at(host, url);
    await host.click('#skip');
    await host.click('#net');
    await host.click('#duel');
    await host.waitForFunction(() => document.getElementById('setup').hidden);
    const code = await host.evaluate(() => JSON.parse(localStorage.frostSave).room);
    assert.match(code, /^[A-F0-9]{16}$/);
    assert.match(await host.$eval('#status', el => el.textContent), new RegExp(code));
    if (process.env.FROSTLINE_ROOM_SCREENSHOT) await host.screenshot({path:process.env.FROSTLINE_ROOM_SCREENSHOT});
    await session(async guest => {
      await countDirectPeerConnections(guest);
      await go(guest, url);
      await at(guest, url);
      await guest.click('#skip');
      await guest.click('#net');
      await guest.type('#code', code);
      assert.equal(await guest.$eval('#code', el => el.value), code);
      await guest.click('#join');
      await guest.waitForFunction(() => arena?.teams.length === 2 && seat === 1);
      await host.waitForFunction(() => arena?.teams.length === 2 && role === 'host');
      assert.equal(await host.evaluate(() => window.__testDirectPeerConnections), 0);
      assert.equal(await guest.evaluate(() => window.__testDirectPeerConnections), 0);
      assert(requests.some(r => r.host === PRIMARY && r.op === 'host'));
      assert(requests.some(r => r.host === PRIMARY && r.op === 'guest'));
    });
  });
});
