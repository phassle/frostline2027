# Browser test and pull request evidence

The [Gherkin scenarios](../../tests/domains/features/browser-gameplay.feature)
describe the journeys executed by [the Puppeteer suite](../../tests/domains/gameplay.test.mjs).
The scenario tags identify the exact journey in `actions.ndjson` and the screenshots
captured for that journey. Puppeteer executes the checks; the feature file is a
Gherkin specification and an evidence index, not separate Cucumber step definitions.
The validator rejects a missing, extra or failing journey, or a missing declared PNG.

From the repository root, using the checked-in dependency lock:

```sh
npm ci --prefix tests/domains --ignore-scripts --no-audit --no-fund
bash scripts/build.sh
FROSTLINE_BROWSER_SCREENSHOTS=1 npm run test:gameplay --prefix tests/domains
node tests/domains/verify-browser-evidence.mjs
```

Each suite invocation creates its own trace and screenshot directory under
`artifacts/frostline-browser/` (or `FROSTLINE_BROWSER_ARTIFACTS`).
The validator checks the most recently started run in that directory. Previous
runs are retained for debugging and cannot supply missing evidence on a retry.
Use separate artifact roots for simultaneous independent test/validation jobs.

Open a PR's **Checks → Browser gameplay → Summary** to retrieve the
`frostline-browser-evidence-<attempt>` artifact. It contains the tested Gherkin,
screenshots and action trace; run artifacts expire after 14 days. The browser
uses the assembled Worker on loopback with isolated test data, not a live game.
Unit, simulation and relay tests still run separately and are not represented as
browser screenshots.

For review, embed only relevant test screenshots in the PR body. The
[opening evidence](evidence/) is one fixed example captured from the [opening
change](https://github.com/phassle/frostline2027/pull/25) in Chromium at 390×844
and 1280×800. The test uses a controlled invocation of the production transition
callback; these stills do not show autoplay timing or certify Safari audio.

## Related mobile browser checks

- The [Mobile HUD scenarios](../../tests/domains/features/mobile-map-hud.feature)
  exercise drawer behavior through the separate **Mobile HUD** job.
- The [Mobile radar scenario](../../tests/domains/features/mobile-radar.feature)
  runs through **Mobile radar (Playwright)**, which retains its own screenshots,
  failure trace and failure clip. Neither suite is duplicated in the six
  Puppeteer evidence journeys above.
