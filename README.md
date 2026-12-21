# Frostline 2027

**Clear the fog. Find the next frontier.**

**[Play Frostline 2027](https://frostline.phasslefy.ai/)** · [Watch the delivery](https://frostline.phasslefy.ai/?delivery=1)

A browser-based winter strategy game. Command a squad from above or zoom into a tank and drive it yourself. Look for the checkered rocket at 01:00. The skunk drops three upgrades every two minutes after that first visit.

<img src="artwork/frostline-2027-per.png" alt="Frostline 2027 poster" width="360">

## Play

- **Solo** — Destroy the rival HQ. Companies and add-ons strengthen your economy but do not end a new match.
- **Co-op** — Share a base, army and production budget against the AI.
- **Free for all** — Each commander gets an independent base, army, power grid and budget. The first rival starts the game. Late arrivals get 25 seconds of building protection. The last HQ standing wins.

Open **Multiplayer**, create a room and share its code. Keep the host tab open. Guests connect through the server relay; the game does not open direct connections between player browsers. The host simulates the match. New rooms support up to eight players including the host.

The host clock steps in 20 ms increments independently of rendering and network delivery. Each wake catches up at most 300 ms; paused and idle time and excess time from a suspended tab are discarded. A slow renderer does not stop the match, but the browser can suspend the host’s timers entirely.

Select a unit and tap terrain to move or an enemy to attack. Drag to pan and pinch or scroll to zoom. Use **FPV** to drive. Open **?** for the field manual.

## Local development

Use Node.js 24 and Bash. Three.js and its license are included under `client/`. No package installation is required.

For a quick single-player preview, run `python3 -m http.server 8080 --bind 127.0.0.1 --directory client` and open `http://127.0.0.1:8080`. Multiplayer requires the Worker and its database.

Run the checks and build from the repository root.

```sh
node score-test.cjs
node test.mjs
node simulation.cjs
bash scripts/build.sh
node scripts/validate-artifact.mjs
```

The build produces `dist/server/index.js`. The Worker serves the game and handles `/sync` using a D1 binding named `DB`.

## Cloudflare deployment

Every push to `main` runs the tests and deploys the game, delivery preview and multiplayer relay together on Cloudflare Workers. Pull requests run checks only. The workflow uses `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` from GitHub Actions secrets. `scripts/cloudflare.mjs` configures Wrangler and provisions the D1 database on the first deployment.

The production address is `frostline.phasslefy.ai`. Both `frostline.phasslefy.com` and the original Workers URL forward game and delivery links to it once the primary site responds over HTTPS. The browser check preserves the path, query and fragment. If the primary is unreachable, gives the wrong readiness response, or you interact with the page first, the game stays on the address you opened. Keep both custom domains attached to the `frostline2027` Worker in Cloudflare; the deploy configuration does not manage those bindings.

To resume a hosted world, reopen its exact original origin in the same browser and choose **Multiplayer → Resume last world**. Use [the original Workers game](https://frostline2027.per-hassle-1b0.workers.dev/?legacy=1) for a world saved there, or [the .com fallback game](https://frostline.phasslefy.com/?legacy=1) for one saved on .com. On .ai, use the regular play address. Host keys are scoped to the origin and are not transferred by forwarding.

### Domain browser regression tests

From the checkout root, with Node.js 24:

```sh
bash scripts/build.sh
npm ci --prefix tests/domains
npm test --prefix tests/domains
```

The same suite runs before deployment in CI. It uses pinned Chromium on Linux; set `CHROME` to an installed executable on other platforms. It runs the built Worker and an in-memory SQLite stand-in for D1 exclusively in the test process. Browser interception serves the three HTTPS origins locally, so the suite checks navigation, fallback and resume without Cloudflare credentials, public DNS/TLS, or real saved worlds. The existing production HTTP smoke runs separately after an authorized deployment.

### Mobile radar acceptance test

The [Gherkin scenario](tests/domains/features/mobile-radar.feature) and the Playwright test share the `@mobile-goals-scan` tag. Playwright owns the radar assertion; the existing Puppeteer tests still cover unrelated gameplay and browser controls. The test starts the assembled Worker locally and uses mobile Chromium at 390 × 844. It does not use a production URL, Cloudflare account, or real player data.

```bash
npm ci --prefix tests/domains
node tests/domains/node_modules/playwright/cli.js install chromium
bash scripts/build.sh
npm run test:playwright --prefix tests/domains
```

Open the **Mobile radar (Playwright)** job summary on the PR for its evidence link. The job saves a screenshot of the live radar on success, and a screenshot, trace and WebM clip on failure. The [repo instructions](AGENTS.md) describe the optional Codex Planner → Generator → Healer workflow; it does not run in CI.


## Source map

- `client/game.js` — rendering, camera, combat, AI, economy and base ownership
- `client/network.js` and `worker/relay.mjs` — rooms, commands, snapshots and relay
- `client/frontier.js` — tutorial, objectives and multiplayer HUD
- `client/supply.js` — rocket, courier and supply drops
- `client/score.js` — adaptive Web Audio music
- `armor.py` — optional Blender generator for the included `client/armor.js` mesh

The Three.js license applies to the bundled library. The game and poster are separate works.

## Original history

The repository includes all nine original commits in `frostline-history.bundle`. To inspect them in a separate checkout, run `git clone -b main ./frostline-history.bundle frostline-original`.

## How we tested and trained the rival

Open the [interactive HTML test report](RIVAL-TESTING.html) (download and open it locally if your GitHub view shows HTML source). It explains the PICT coverage matrix, Bombadil checks, paired Jev trial, self-play leagues and locked final evaluation.

We evolved **game-engine strategies**, not a neural model. Candidate policies changed how the rival invested, repaired and advanced; past champions and mutated opponents challenged them. The final candidate was selected before the locked test: eight unseen scripted opponent families, 16 variants each and four centered ring layouts, played twice with identical starting conditions. The candidate won **319/512** cases; the original engine won **2/512**. A wide-flank opponent still beat or held it in every case. The results are simulation evidence, not a human win-rate estimate. No Jev calls were used in this run.
