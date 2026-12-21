import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';
import { before, after } from 'node:test';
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

function setReadyMode(mode) {
  readyMode = mode;
}

// Each test file gets its own SQLite database and Chromium process.
export { ALIAS, HOSTS, PRIMARY, WORKERS, at, binding, db, go, origin, pending,
  requests, session, setReadyMode, waitReadyRequest, worker };
