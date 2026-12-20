import assert from 'node:assert/strict';
import { appendFile, mkdir, mkdtemp, rename, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

const artifact = new URL('../../dist/server/index.js', import.meta.url);
const evidenceRoot = process.env.FROSTLINE_BROWSER_ARTIFACTS ||
  fileURLToPath(new URL('../../artifacts/frostline-browser/', import.meta.url));
const capturePass = process.env.FROSTLINE_BROWSER_SCREENSHOTS === '1';

let browser, server, origin, evidence;
const trace = (journey, action, result = {}) => appendFile(join(evidence, 'actions.ndjson'),
  JSON.stringify({ journey, action, ...result }) + '\n');

before(async () => {
  await mkdir(evidenceRoot, { recursive: true });
  evidence = await mkdtemp(join(evidenceRoot, 'run-'));
  // Publish the current run before testing, so a failed run cannot use older evidence.
  const marker = join(evidence, 'latest-run.tmp');
  await writeFile(marker, basename(evidence) + '\n');
  await rename(marker, join(evidenceRoot, 'latest-run'));
  await trace('suite', 'start', { surface: 'assembled Worker on loopback; no deployment' });
  try {
    const { default: worker } = await import(artifact.href);
    server = createServer(async (req, res) => {
      try {
        const url = new URL(req.url, origin);
        // No persistence, production credentials or relay calls in these journeys.
        if (url.origin !== origin || url.pathname === '/sync' || req.method !== 'GET') {
          res.writeHead(405).end('Relay is not enabled for these local journeys');
          return;
        }
        const reply = await worker.fetch(new Request(url, { headers: req.headers }), {});
        res.writeHead(reply.status, Object.fromEntries(reply.headers));
        res.end(Buffer.from(await reply.arrayBuffer()));
      } catch {
        res.writeHead(500).end('Local Worker failed');
      }
    });
    server.on('connect', (_req, socket) => socket.destroy());
    await new Promise((ok, bad) => {
      server.once('error', bad);
      server.listen(0, '127.0.0.1', ok);
    });
    origin = 'http://127.0.0.1:' + server.address().port;
    const args = ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--disable-background-networking',
      '--proxy-server=' + origin, '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'];
    if (process.env.FROSTLINE_ISOLATED_CONTAINER === '1') args.push('--no-sandbox');
    browser = await puppeteer.launch({
      executablePath: process.env.CHROME || await chromium.executablePath(),
      headless: 'shell', pipe: true, protocolTimeout: 35000, args,
    });
    await trace('suite', 'ready', { browser: await browser.version() });
  } catch (error) {
    await trace('suite', 'setup failed', { error: String(error.message) });
    throw error;
  }
}, { timeout: 60000 });

after(async () => {
  try { await browser?.close(); }
  finally {
    if (server?.listening) await new Promise(ok => server.close(ok));
    if (evidence) await trace('suite', 'cleanup');
  }
});

async function session(journey, viewport, run, setupBriefing, setupOpening) {
  const context = await browser.createBrowserContext();
  let page;
  const requests = [], errors = [], external = [];
  const step = (action, result) => trace(journey, action, result);
  try {
    page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.setDefaultNavigationTimeout(60000);
    // Keep software Chromium responsive on a shared runner. Only game frames
    // are paced; the real loop, canvas, DOM controls and keyboard still run.
    await page.evaluateOnNewDocument(() => {
      const raf = window.requestAnimationFrame.bind(window);
      let lastGameFrame = -Infinity;
      window.requestAnimationFrame = callback => {
        if (callback.name !== 'loop') return raf(callback);
        const paced = now => {
          if (now - lastGameFrame < 120) { raf(paced); return; }
          lastGameFrame = now;
          callback(now);
        };
        return raf(paced);
      };
    });
    await page.setViewport(viewport);
    if (setupOpening) await page.evaluateOnNewDocument(() => {
      // Retain the poster on slow software-rendered CI until the test has inspected it.
      // All other timers remain real; release exactly the production transition callback.
      if(window.top!==window)return;
      const arm=window.setTimeout.bind(window);
      let advancePoster;
      window.finishPosterForTest=()=>advancePoster?.();
      window.setTimeout=(callback,delay,...args)=>{
        if(delay!==2850)return arm(callback,delay,...args);
        const timer=arm(callback,45000,...args);
        advancePoster=()=>{clearTimeout(timer);arm(callback,0,...args)};
        return timer;
      };
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.origin === origin) requests.push(url.pathname); // no URLs with parameters or relay bodies
      else if (['http:', 'https:'].includes(url.protocol)) external.push(url.origin);
    });
    await step('open home', { viewport });
    await page.goto(origin + (setupOpening ? '/' : '/?play=1'), { waitUntil: 'domcontentloaded' });
    if (setupOpening) await setupOpening(page, step);
    await page.waitForFunction(() => document.getElementById('brief')?.open, { polling: 'mutation', timeout: 35000 });
    assert.equal(await page.title(), 'Frostline 2027');
    if (setupBriefing) await setupBriefing(page, step);
    await step('skip tutorial');
    await page.click('#skip');
    await page.waitForSelector('#brief[open]', { hidden: true });
    await run(page, step);
    assert.deepEqual(errors, [], 'Browser emitted application errors');
    assert(!requests.includes('/sync'), 'An offline journey attempted to use the relay');
    assert.deepEqual(external, [], 'Browser attempted to contact a non-loopback origin');
    await step('passed');
  } catch (error) {
    await step('failed', { error: error.message, pageErrors: errors, localRequests: requests });
    if (page) {
      const screenshot = basename(journey) + '.failure.png';
      try {
        await page.screenshot({ path: join(evidence, screenshot), timeout: 8000 });
        await step('failure screenshot', { file: screenshot });
      } catch (captureError) {
        await step('failure screenshot unavailable', { error: captureError.message });
      }
    }
    throw error;
  } finally { await context.close(); }
}

function manualViewport() {
  const panel = document.getElementById('modal');
  const heading = document.getElementById('title');
  const instructions = document.querySelector('#info > b');
  const viewport = window.visualViewport;
  const rect = panel.getBoundingClientRect();
  const top = Math.max(viewport?.offsetTop ?? 0, rect.top + panel.clientTop);
  const bottom = Math.min((viewport?.offsetTop ?? 0) + (viewport?.height ?? innerHeight),
    rect.top + panel.clientTop + panel.clientHeight);
  const h = heading.getBoundingClientRect();
  const firstText = document.createRange();
  firstText.selectNodeContents(instructions);
  const firstLines = [...firstText.getClientRects()];
  return {
    heading: heading.textContent.trim(), instructions: instructions.textContent.trim(),
    headingVisible: h.top >= top - 1 && h.bottom <= bottom + 1,
    instructionsVisible: firstLines.length > 0 && firstLines.every(r => r.top >= top - 1 && r.bottom <= bottom + 1),
    scrollTop: panel.scrollTop, focus: document.activeElement?.id,
  };
}

for (const [width, height] of [[320, 568], [390, 844]]) {
  const journey = 'mobile-manual-' + width + 'x' + height;
  test(journey + ' reveals the start of Help and resumes using the keyboard', { timeout: 110000 }, async () => {
    await session(journey, { width, height, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
      async (page, step) => {
        await step('open Help');
        await page.click('#help');
        await page.waitForSelector('#modal[open]', { visible: true });
        const atOpen = await page.evaluate(manualViewport);
        await step('manual heading and first instructions', atOpen);
        assert.equal(atOpen.heading, 'Field manual');
        assert.match(atOpen.instructions, /^Protect your HQ\./);
        assert(atOpen.headingVisible && atOpen.instructionsVisible,
          'Field Manual heading and first instructions are clipped at ' + width + 'x' + height);
        assert.equal(atOpen.scrollTop, 0, 'Opening Help must start at the top');
        const dialog = await page.$('::-p-aria([name="Field manual"][role="dialog"])');
        assert(dialog, 'The Field Manual dialog must have an accessible name');
        assert.equal(atOpen.focus, 'title', 'Keyboard focus starts at the Field Manual heading');
        if (capturePass) await page.screenshot({ path: join(evidence, journey + '.png') });

        await step('Tab to Resume');
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'resume');
        await step('press Enter on Resume');
        await page.keyboard.press('Enter');
        await page.waitForSelector('#modal[open]', { hidden: true });
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'help', 'Resume returns focus to Help');
        await page.waitForSelector('#all', { visible: true });
      });
  });
}

test('desktop enters and leaves FPV and opens and closes Multiplayer', { timeout: 110000 }, async () => {
  await session('desktop-gameplay', { width: 1280, height: 800 }, async (page, step) => {
    await page.waitForSelector('#fp', { visible: true });
    await step('click FPV');
    await page.click('#fp');
    await page.waitForSelector('body.fighting #aim:not([hidden])', { visible: true });
    assert.match(await page.$eval('#fp', el => el.textContent), /Overview/);
    if (capturePass) await page.screenshot({ path: join(evidence, 'desktop-fpv.png') });
    await step('press F to return to Overview');
    await page.keyboard.press('f');
    await page.waitForFunction(() => !document.body.classList.contains('fighting') &&
      document.getElementById('aim').hidden, { polling: 'mutation' });
    assert.equal(await page.$eval('#fp', el => el.textContent.trim()), 'FPV');
    assert.equal(await page.$eval('#aim', el => el.hidden), true);

    await step('click Multiplayer');
    await page.click('#net');
    await page.waitForSelector('#lobby[open]', { visible: true });
    assert.equal(await page.$eval('#lobby h2', el => el.textContent.trim()), 'Multiplayer');
    assert.equal(await page.$eval('#setup', el => el.hidden), false);
    if (capturePass) await page.screenshot({ path: join(evidence, 'desktop-multiplayer.png') });
    await step('click Close');
    await page.click('#closeLobby');
    await page.waitForSelector('#lobby[open]', { hidden: true });
    await step('select units back in the game');
    await page.click('#all');
    await page.waitForFunction(() => /[1-9]\d* SELECTED/.test(document.getElementById('sel').textContent));
    assert.equal(await page.evaluate(() => Boolean(localStorage.frostSave)), false);
  });
});

test('mobile solo can raise difficulty in an existing match without resetting it', { timeout: 110000 }, async () => {
  await session('mobile-difficulty', { width: 390, height: 844, isMobile: true, hasTouch: true },
    async (page, step) => {
      await step('select the starting army');
      await page.click('#all');
      await page.waitForFunction(() => /[1-9]\d* SELECTED/.test(document.getElementById('sel').textContent));
      // A real map interaction starts the match clock without relying on Radar.
      await step('tap the map to start the match clock');
      const { width, height } = page.viewport();
      const x = width / 2, y = height / 2;
      assert(await page.evaluate((x, y) => document.elementFromPoint(x, y) === screenEl, x, y));
      await page.touchscreen.tap(x, y);
      await page.waitForFunction(() => elapsed > 0);
      await step('open Pause');
      await page.click('#pause');
      await page.waitForSelector('#modal[open] #pause-rival-difficulty', { visible: true });
      const readState = () => ({
        cash, elapsed, ids: units.map(u => u.id), selected: selected.map(u => u.id),
        level: snapshot().rivalPortfolio.difficulty,
        interval: rivalDecisionInterval(rivalPortfolio.difficulty),
      });
      const before = await page.evaluate(readState);
      assert.equal(before.level, 'beginner');
      assert.equal(before.interval, 4);
      assert.equal(await page.$eval('#pause-rival-difficulty', el => el.value), 'beginner');
      await step('select Advanced from Pause');
      await page.select('#pause-rival-difficulty', 'advanced');
      assert.deepEqual(await page.evaluate(readState), { ...before, level: 'advanced', interval: 1 });
      if (capturePass) await page.screenshot({path:join(evidence,'mobile-difficulty.png')});
      await page.click('#resume');
      await page.waitForSelector('#modal[open]', { hidden: true });
      await page.waitForFunction(previous => elapsed > previous, {}, before.elapsed);
      await page.click('#pause');
      assert.equal(await page.$eval('#pause-rival-difficulty', el => el.value), 'advanced');
      await page.click('#resume');
    }, async (page, step) => {
      await page.waitForSelector('#brief[open] #rival-difficulty', { visible: true });
      assert.equal(await page.$eval('#rival-difficulty', el => el.value), 'intermediate');
      await step('select Beginner in the briefing');
      await page.select('#rival-difficulty', 'beginner');
    });
});

for (const [width, height] of [[390,844],[1280,800]]) {
  test('poster → delivery → redesigned briefing at '+width+'×'+height, {timeout:110000}, async()=>{
    await session('opening-'+width+'x'+height,{width,height,isMobile:width<500,hasTouch:width<500},
      async(page)=>{
        await page.waitForSelector('#all',{visible:true});
        assert.equal(await page.$eval('#opening',element=>element.hidden),true);
      },async(page,step)=>{
        assert.equal(await page.$eval('#rival-difficulty', el=>el.value),'intermediate');
        assert.equal(await page.$eval('#brief-progress',el=>el.value),1);
        await page.click('#go');
        assert.equal(await page.$eval('#topic',el=>el.textContent),'Take command');
        assert.equal(await page.$eval('#brief-progress',el=>el.value),2);
        await page.click('#brief-back');
        assert.equal(await page.$eval('#topic',el=>el.textContent),'Cold Pass');
        if(capturePass)await page.screenshot({path:join(evidence,'brief-'+width+'.png')});
        await step('briefing supports Next and Back');
      },async(page,step)=>{
        await page.waitForSelector('#opening-poster img',{visible:true});
        assert.equal(await page.$eval('#brief',el=>el.open),false);
        await page.waitForFunction(()=>document.querySelector('#opening-poster img')?.naturalWidth===800);
        if(width<500){
          await page.click('#opening-sound');
          await page.waitForFunction(()=>document.getElementById('opening-sound').textContent==='Sound on');
          await step('sound button unlocks the original fanfare');
        }
        if(capturePass)await page.screenshot({path:join(evidence,'poster-'+width+'.png')});
        await page.evaluate(()=>window.finishPosterForTest());
        await page.waitForSelector('#opening-delivery iframe',{visible:true});
        assert.equal(await page.$eval('#opening-delivery iframe',el=>el.getAttribute('src')),'/?delivery=1&embed=1');
        const reel = await (await page.$('#opening-delivery iframe')).contentFrame();
        assert(reel,'The reel loads in the opening');
        await reel.waitForSelector('body.reel canvas',{visible:true});
        if(capturePass)await page.screenshot({path:join(evidence,'delivery-'+width+'.png')});
        await page.click('#opening-play');
        assert.equal(await page.$('#opening-delivery iframe'),null);
        assert.equal(new URL(page.url()).search,'');
        await step('first visit opened poster, real delivery reel, then Start game');
      });
  });
}
