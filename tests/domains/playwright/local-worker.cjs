const { createServer } = require('node:http');
const { copyFile, mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

async function serveWorker() {
  const directory = await mkdtemp(join(tmpdir(), 'frostline-radar-'));
  let worker;
  try {
    // The deploy target is an ESM Worker named .js. An exact .mjs copy makes
    // Node's loading unambiguous inside the Playwright runner.
    const module = join(directory, 'worker.mjs');
    await copyFile(resolve(__dirname, '../../../dist/server/index.js'), module);
    ({ default: worker } = await import(pathToFileURL(module).href));
    if (typeof worker?.fetch !== 'function') throw new Error('Built Worker did not export fetch');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      // These routes exercise the assembled game only. Never invoke D1, a hosted
      // opponent/coach, or the multiplayer relay from this synthetic solo test.
      if (req.method !== 'GET' || url.pathname === '/sync' || url.pathname === '/coach-tip') {
        res.writeHead(405).end('Not available in the local solo fixture');
        return;
      }
      const result = await worker.fetch(new Request(url), {});
      res.writeHead(result.status, Object.fromEntries(result.headers));
      res.end(Buffer.from(await result.arrayBuffer()));
    } catch (error) {
      res.writeHead(500).end(String(error));
    }
  });
  await new Promise((ready, fail) => {
    server.once('error', fail);
    server.listen(0, '127.0.0.1', ready);
  });
  return {
    origin: 'http://127.0.0.1:' + server.address().port,
    close: () => new Promise((done, fail) => server.close(error => error ? fail(error) : done())),
  };
}

module.exports = { serveWorker };
