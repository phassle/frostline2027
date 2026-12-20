# Frostline contributor instructions

## Playwright Planner → Generator → Healer

- Use the pinned Playwright version in `tests/domains/package-lock.json`. The definitions in `.codex/agents/` are based on `playwright init-agents --loop=codex` and narrowed for Frostline. They are optional local agents, not CI automation.
- **Planner:** describe a user-visible behavior in Gherkin, including the outcome that distinguishes a working feature from a click that does nothing. Inspect only a loopback test fixture.
- **Generator:** propose one Playwright test linked to the Gherkin scenario by its tag. Use the same assembled Worker and starter state as CI. A maintainer applies the reviewed diff; do not keep a parallel Puppeteer copy of the same assertions.
- **Healer:** read-only, proposals only. Diagnose a failure and propose a narrow test-locator fix only when the intended UI behavior has not changed. Never write files, edit CI, alter production, weaken or remove assertions, change expected values, widen timeouts or retries, or skip/focus/quarantine a check. If behavior changed, report a product regression rather than making it pass.
- Review a failing example with unchanged behavior assertions before accepting a repair. In the PR, link the scenario, the run and its screenshots or failure trace/clip as appropriate. Never include player information or secrets in evidence.

## Before opening a pull request

For every new Frostline PR, use Matt Pocock's `pr` skill to prepare the PR
body **before** calling `gh pr create` or creating the PR through GitHub.
In Codex, invoke `$pr`; in clients that offer the slash command, use `/pr`.
Use it again for a substantive PR description rewrite. The skill prepares the
description; it does not authorize creating, merging, or deploying a change.

If the skill is unavailable in this session, follow the repository's
[PR template](.github/pull_request_template.md) as the fallback. Record the
change, concrete before/after evidence, merge reversibility and blast radius.
Do not invent test results or screenshots.

For player-visible changes, link the relevant Given/When/Then scenarios and
actual tests, and embed relevant before/after screenshots inline when available.
Link the exact CI run or artifact once it exists; mark pending results as
pending. Use only synthetic or otherwise approved screenshots. See
[the browser evidence guide](docs/testing/README.md).
