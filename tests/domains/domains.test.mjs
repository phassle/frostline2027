import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';
import { before, after, test } from 'node:test';
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

const PRIMARY = 'frostline.phasslefy.ai';
const ALIAS = 'frostline.phasslefy.com';
const WORKERS = 'frostline2027.per-hassle-1b0.workers.dev';
const HOSTS = [PRIMARY, ALIAS, WORKERS];
const origin = host => 'https://' + host;
const artifact = new URL('../../dist/server/index.js', import.meta.url);

let db, browser, worker;
let readyMode = 'native';
const pending = new Map();
const requests = [];

function binding(database) {
  return { prepare(sql) {
    const statement = database.prepare(sql);
    return {
      run: () => statement.run(),
      bind: (...args) => ({
        first: () => statement.get(...args),
        all: () => ({ results: statement.all(...args) }),
        run: () => statement.run(...args),
      }),
    };
  }};
}

before(async () => {
  worker = (await import(artifact.href)).default;
  db = new DatabaseSync(':memory:');
  const args = ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader',
    '--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND'];
  if (process.env.FROSTLINE_ISOLATED_CONTAINER === '1') args.push('--no-sandbox');
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME || await chromium.executablePath(),
    headless: 'shell', args,
  });
}, { timeout: 60000 });

after(async () => {
  await browser?.close();
  db?.close();
});

async function session(run) {
  const context = await browser.createBrowserContext();
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    await page.setViewport({ width: 1024, height: 768 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const env = { DB: binding(db) };
    // These are synthetic origins. Chromium performs navigation, redirects,
    // CORS, and origin-scoped storage, but every request is handled locally.
    await page.setRequestInterception(true);
    page.on('requestfailed', request => {
      const event = pending.get(request);
      if (event) { event.closed = true; pending.delete(request); }
    });
    page.on('request', async request => {
      try {
        const url = new URL(request.url()), host = url.hostname;
        if (url.protocol !== 'https:' || !HOSTS.includes(host)) {
          await request.abort('blockedbyclient'); return;
        }
        const body = request.hasPostData() ? await request.fetchPostData() : undefined;
        // Never retain owner tokens in output.
        const op = url.pathname === '/sync' && body ? JSON.parse(body).op : undefined;
        const event = { host, path: url.pathname, op, closed: false };
        requests.push(event);
        if (host === PRIMARY && url.pathname === '/ready' && readyMode !== 'native') {
          if (readyMode === 'transport') { await request.abort('connectionfailed'); return; }
          if (readyMode === 'pending') { pending.set(request, event); return; }
          await request.respond({ status: readyMode === 'unavailable' ? 503 : 200,
            headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
            body: readyMode === 'wrong-body' ? 'Not Frostline' : 'Unavailable' });
          return;
        }
        const reply = await worker.fetch(new Request(url, { method: request.method(),
          headers: request.headers(), body }), env);
        await request.respond({ status: reply.status, headers: Object.fromEntries(reply.headers),
          body: Buffer.from(await reply.arrayBuffer()) });
      } catch (error) {
        // A navigation or AbortController may cancel an already-paused request.
        if (!/Invalid InterceptionId|Target closed|Session closed/.test(String(error))) {
          errors.push(error.message);
          if (!request.isInterceptResolutionHandled()) await request.abort().catch(() => {});
        }
      }
    });
    await run(page, context);
    assert.deepEqual(errors, [], 'Browser emitted application errors');
  } finally {
    readyMode = 'native';
    pending.clear();
    await context.close();
  }
}

async function go(page, url) {
  try { await page.goto(url, { waitUntil: 'domcontentloaded' }); }
  catch (error) {
    // Successful browser-driven forwarding can interrupt the first navigation.
    if (!String(error).includes('net::ERR_ABORTED')) throw error;
  }
}
async function at(page, url, delivery = false) {
  await page.waitForFunction(value => location.href === value, {}, url);
  if (!delivery && await page.$eval('#opening', el => !el.hidden)) await page.locator('#opening section:not([hidden]) :is(#opening-skip,#opening-play)').click();
  await page.waitForSelector(delivery ? '#reel' : '#brief[open]', { visible: true });
  assert.equal(await page.title(), 'Frostline 2027');
  assert.equal(await page.evaluate(() => Boolean(document.querySelector('#reel'))), delivery);
}
async function waitReadyRequest(from) {
  for (let i = 0; i < 80; i++) {
    const hit = requests.slice(from).find(r => r.host === PRIMARY && r.path === '/ready');
    if (hit) return hit;
    await delay(50);
  }
  assert.fail('No real browser readiness request was received');
}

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
    // The test suite creates rooms later; an empty fresh database has not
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
      readyMode = mode;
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
      readyMode = 'pending';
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

for (const host of [ALIAS, WORKERS]) {
  test(host + ' resumes an existing host world on the same origin after .ai recovers', async () => {
    await session(async page => {
      readyMode = 'unavailable';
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
      readyMode = 'native';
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
