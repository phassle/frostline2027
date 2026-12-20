# Frostline contributor instructions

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
