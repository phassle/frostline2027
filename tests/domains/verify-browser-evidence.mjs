import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const spec = new URL('./features/browser-gameplay.feature', import.meta.url);
const evidenceRoot = process.argv[2] || process.env.FROSTLINE_BROWSER_ARTIFACTS ||
  fileURLToPath(new URL('../../artifacts/frostline-browser/', import.meta.url));

const run = (await readFile(join(evidenceRoot, 'latest-run'), 'utf8')).trim();
assert.match(run, /^run-[A-Za-z0-9]{6}$/, 'Invalid browser evidence run marker');
const evidence = join(evidenceRoot, run);

const scenarios = new Map();
let tags = [];
for (const raw of (await readFile(spec, 'utf8')).split(/\r?\n/)) {
  const line = raw.trim();
  if (line.startsWith('@')) tags.push(...line.split(/\s+/));
  if (!line.startsWith('Scenario:')) continue;
  const journeys = tags.filter(tag => tag.startsWith('@journey_'));
  const screenshots = tags.filter(tag => tag.startsWith('@shot_')).map(tag => tag.slice(6));
  tags = [];
  assert.equal(journeys.length, 1, line + ' must declare exactly one journey tag');
  const id = journeys[0].slice(9);
  assert.match(id, /^[\w-]+$/);
  assert(!scenarios.has(id), 'Duplicate journey tag: ' + id);
  assert(screenshots.length, line + ' must declare at least one screenshot');
  scenarios.set(id, screenshots);
}
assert(scenarios.size, 'No Gherkin scenarios were found');

const rows = (await readFile(join(evidence, 'actions.ndjson'), 'utf8')).trim().split(/\r?\n/).map(line => JSON.parse(line));
assert.equal(rows.at(-1)?.action, 'cleanup', 'Current browser evidence run did not finish');
assert.equal(rows.at(-1)?.journey, 'suite', 'Current browser evidence run did not finish');
const started = rows.filter(row => row.action === 'open home').map(row => row.journey).sort();
const passed = rows.filter(row => row.action === 'passed').map(row => row.journey).sort();
const expected = [...scenarios.keys()].sort();
assert.deepEqual(started, expected, 'Gherkin journeys do not match the executed browser tests');
assert.deepEqual(passed, expected, 'Each Gherkin journey must have exactly one passed result');
assert(!rows.some(row => row.action === 'failed' || row.action === 'setup failed'), 'Browser failure in the action trace');

const checked = new Set();
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
for (const screenshots of scenarios.values()) {
  for (const filename of screenshots) {
    assert.match(filename, /^[\w-]+\.png$/);
    assert(!checked.has(filename), 'Duplicate screenshot tag: ' + filename);
    checked.add(filename);
    const bytes = await readFile(join(evidence, filename));
    assert(bytes.length > 32 && bytes.subarray(0, 8).equals(pngSignature), 'Invalid screenshot: ' + filename);
  }
}
console.log(`Matched ${expected.length} documented Gherkin journeys to passing tests and ${checked.size} PNG screenshots.`);
