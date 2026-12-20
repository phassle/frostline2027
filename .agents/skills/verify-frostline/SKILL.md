---
name: verify-frostline
description: Drive the local Frostline browser game and capture deterministic evidence for the mobile Field Manual, desktop FPV, and opening and leaving Multiplayer.
disable-model-invocation: true
---

# Verify Frostline

## Launch and doctor

From the repository root, use Node.js 24 and install the browser packages pinned in the lockfile. No account or production credentials are needed.

    npm ci --prefix tests/domains --ignore-scripts --no-audit --no-fund
    bash scripts/build.sh
    npm run test:gameplay --prefix tests/domains

The runner uses a free loopback port, serves the assembled Worker, confirms the game title and tutorial before each journey, and closes its own browser and server. It blocks other origins and rejects relay use; do not attach it to the live game. Use CHROME only to point at a compatible already-installed Chromium. FROSTLINE_ISOLATED_CONTAINER=1 permits the same browser fallback as CI, only inside an isolated test runner.

## Drive

See the [feature map](features/README.md) for user entry points and observable pass conditions. Drive the real UI. The test uses no in-game setters, account, multiplayer room, cloud secret or external service. Set FROSTLINE_BROWSER_SCREENSHOTS=1 to retain successful checkpoint frames for a local review.

## Evidence and cleanup

The runner writes an action log (actions.ndjson), plus screenshots for failed browser journeys, to artifacts/frostline-browser/ by default. Override with FROSTLINE_BROWSER_ARTIFACTS to keep baseline/changed runs separate. Review the failing action and screenshot together. The browser and HTTP server close after the run. The PR-only browser job keeps failures for seven days.

Coverage is deterministic Chromium with mobile viewport emulation. The test paces the actual animation loop on software-rendered CI so clicks and screenshots remain responsive. The suite does not establish physical-device Safari behavior, full multiplayer relay behavior, or a randomized input sweep.
