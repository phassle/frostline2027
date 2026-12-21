import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workerPath = resolve(projectRoot, "dist/server/index.js");
const source = await readFile(workerPath, "utf8");

// A data URL forces ESM parsing even though the generated output has no package.json.
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const workerModule = await import(moduleUrl);
assert.equal(
  typeof workerModule.default?.fetch,
  "function",
  `${pathToFileURL(workerPath)} must export default.fetch`,
);

for (const path of ["/", "/?delivery=1"]) {
  const response = await workerModule.default.fetch(new Request("https://example.test" + path));
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Frostline 2027/);
}

console.log("Artifact is valid ESM and exports default.fetch");

const hosts = [
  "frostline.phasslefy.ai",
  "frostline.phasslefy.com",
  "frostline2027.per-hassle-1b0.workers.dev",
];
for (const host of hosts) {
  const url = "https://" + host + "/?delivery=1";
  for (const method of ["GET", "HEAD"]) {
    const response = await workerModule.default.fetch(new Request(url.replace("https:", "http:"), { method }));
    assert.equal(response.status, 308);
    assert.equal(response.headers.get("location"), url);
    assert.equal(await response.text(), "");
    assert.equal(response.headers.get("strict-transport-security"), null);
  }
  for (const path of ["/sync", "/coach-tip"]) {
    const response = await workerModule.default.fetch(new Request("http://" + host + path, { method: "POST" }));
    assert.equal(response.status, 403);
    assert.equal(response.headers.get("location"), null);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
  const response = await workerModule.default.fetch(new Request(url));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("strict-transport-security"), "max-age=31536000");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.match(response.headers.get("permissions-policy"), /camera=\(\)/);
  assert.match(response.headers.get("content-security-policy"), /frame-ancestors 'none'/);
  assert.doesNotMatch(response.headers.get("content-security-policy"), /script-src[^;]*'unsafe-inline'/);
  const embed = await workerModule.default.fetch(new Request(url + "&embed=1"));
  assert.equal(embed.headers.get("x-frame-options"), "SAMEORIGIN");
  assert.match(embed.headers.get("content-security-policy"), /frame-ancestors 'self'/);
  assert.doesNotMatch(await embed.text(), /fetch\(primary\+'\/ready'/);
  const html = await response.text();
  const inline = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  if (host === hosts[0]) assert.equal(inline, undefined);
  else {
    assert.ok(inline);
    const {createHash} = await import("node:crypto");
    const hash = createHash("sha256").update(inline).digest("base64");
    assert.ok(response.headers.get("content-security-policy").includes("'sha256-" + hash + "'"));
  }
}
const loopback = await workerModule.default.fetch(new Request("http://127.0.0.1/"));
assert.equal(loopback.status, 200);
assert.equal(loopback.headers.get("strict-transport-security"), null);
console.log("HTTPS and browser security policy validated for all three production addresses");
