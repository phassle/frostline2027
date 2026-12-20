# Optional Jev coach

The first tip is always calculated locally. In selected solo map situations with two
possible moves, an explicitly enabled deployment offers **Ask Jev**. This only happens
after the player chooses the button. The browser sends five restricted game-state labels
(no names, room codes, positions, chat or replays). The Worker pins Jev 1.16.0 and chooses
from two predefined moves. The browser ignores a reply if it comes late or no longer fits
the situation; a weak, malformed, missing or rejected reply leaves the local tip unchanged.
Jev never controls units.

## Deploy and disable

- Use the existing dedicated TypeSafe key as the Cloudflare Worker secret `TYPESAFE_API_KEY`.
  Never put it in JavaScript, GitHub variables, or logs.
- The deployment stays off unless the GitHub repository variable
  `FROSTLINE_ENABLE_JEV_COACH` is exactly `1`. Re-run the normal deployment after changing
  the flag; the generated Worker variable is `COACH_JEV_ENABLED`. With either the flag or
  key missing, the Jev button is not offered.
- The existing D1 binding stores only a singleton global request counter (no identities
  or game state). The limit is 12 calls per UTC minute and 160 per UTC day. A failed quota
  reservation prevents a provider call. Setting the flag to off does not require deleting
  a save, removing the coach, or clearing the counter.

Run `bash scripts/build.sh`, then `node --test tests/domains/coach.test.mjs`.
The browser test uses a stub for provider responses and verifies a real Chromium
match remains interactive. The endpoint test checks request limits, allowed answers,
and fallback locally. No automatically generated traffic goes to TypeSafe in CI.
