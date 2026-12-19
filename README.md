# Frostline 2027

**Clear the fog. Find the next frontier.**

**[Play Frostline 2027](https://frostline.phasslefy.ai/)** · [Watch the delivery](https://frostline.phasslefy.ai/?delivery=1)

A browser-based winter strategy game. Command a squad from above or zoom into a tank and drive it yourself. Look for the checkered rocket at 01:00. The skunk drops three upgrades every two minutes after that first visit.

<img src="artwork/frostline-2027-per.png" alt="Frostline 2027 poster" width="360">

## Play

- **Solo** — Destroy the enemy HQ or scale two companies and integrate an add-on while defending your base.
- **Co-op** — Share a base, army and production budget against the AI.
- **Free for all** — Each commander gets an independent base, army, power grid and budget. The first rival starts the game. Late arrivals get 25 seconds of building protection. The last HQ standing wins.

Open **Multiplayer**, create a room and share its code. Keep the host tab open. Guests connect through WebRTC when available, with a server relay as fallback. The host simulates the match. The practical player limit depends on the host device and connection.

The host clock steps in 20 ms increments, independently of rendering and network delivery. Each wake catches up at most 300 ms; paused and idle time and excess time from a suspended tab are discarded. A slow renderer does not stop the match, but the browser can suspend the host's timers entirely.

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

The production address is `frostline.phasslefy.ai`. Both `frostline.phasslefy.com` and the original Workers URL forward game and delivery links to it once the primary site responds over HTTPS. If it is unavailable or you have already started playing, the game stays on the address you opened. Keep both custom domains attached to the `frostline2027` Worker in Cloudflare.

To resume a world hosted on the original Workers address, open [the original game](https://frostline2027.per-hassle-1b0.workers.dev/?legacy=1) in the same browser and choose **Multiplayer → Resume last world**. The host key stays in that browser.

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
