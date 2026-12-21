---
name: verify-frostline
description: Drive a local assembled Frostline Worker and capture browser evidence for the opening, mobile Field Manual, solo difficulty, desktop FPV and Multiplayer. Use separate synthetic domain fixtures for creating, sharing and resuming rooms.
disable-model-invocation: true
---

# Verify Frostline

## Launch and doctor

From the repository root, identify the exact revision under review, use Node.js 24 and install the pinned browser packages. No account or production credentials are needed.

    git rev-parse HEAD
    npm ci --prefix tests/domains --ignore-scripts --no-audit --no-fund
    bash scripts/build.sh
    node scripts/validate-artifact.mjs

The build check must pass before driving. The gameplay suite starts one assembled Worker on a free loopback port and one Chromium instance. It logs the browser as ready, uses a clean browser context per journey, and confirms title and briefing before driving the game. It blocks other origins and rejects relay use. Never point either suite at a live game. Use `CHROME` only for a compatible locally installed Chromium. Enable `FROSTLINE_ISOLATED_CONTAINER=1` only inside an isolated test runner.

## Drive

Follow the [feature map](features/README.md) for user entry points and observable pass conditions. Drive the real UI. The deterministic checkpoints pace actual rendering and release the opening's real transition callback; they do not simulate success or bypass game actions.

    FROSTLINE_BROWSER_SCREENSHOTS=1 npm run test:gameplay --prefix tests/domains
    node tests/domains/verify-browser-evidence.mjs

Run the [room-sharing and resume checks](features/multiplayer-lobby.md) separately when touching multiplayer or aliases. That suite intercepts all allowed browser traffic into the assembled local Worker with in-memory SQLite. Its hostnames look like production, but requests are synthetic and never go to those sites. Use the [candidate checklist](plans/multiplayer-release.md) only to qualify the next multiplayer release, not to infer shipped coverage.

## Evidence and cleanup

The gameplay runner writes `actions.ndjson`, failure screenshots when captured, and successful checkpoint PNGs with screenshots enabled. Its default root is `artifacts/frostline-browser/`; set `FROSTLINE_BROWSER_ARTIFACTS` to separate baseline and candidate runs. Validate the latest run against the Gherkin journey/PNG tags. A passing older run is not evidence for a failed new one.

On a failed drive, keep the artifacts, recheck build/runner health, and restart from a known browser state before retrying. Browser contexts close after each journey; the browser and server close after the suite. Check the trace's `cleanup` event and evidence files. The **Browser gameplay** GitHub job links its screenshot/trace/Gherkin artifact in the run summary and retains it for 14 days. See [browser evidence](../../../docs/testing/README.md) for the other mobile checks.

These checks cover Chromium with mobile viewport emulation. They do not prove physical-device Safari behavior, exact intro timing, audible output, hosted Cloudflare/D1 behavior, or randomized input coverage. Maintain this existing skill with Lauren Tan's [pstack updater](https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/maintain-verification-skill/SKILL.md), not the creation skill.
