# Multiplayer lobby, sharing and resumption

## How to get to it (user POV)

In the game, click **Multiplayer**. You can close the dialog without leaving solo play, start a room and share its code, or resume a save from the same browser origin.

## Offline lobby: open and close

In the gameplay suite, open Multiplayer, confirm the dialog heading and setup choices, then click **Close**. Select units again: the same solo game responds, there is no saved room, and no relay request was made. Do not select Create, Join or Resume in this relay-disabled suite.

Evidence: `desktop-gameplay` in the [gameplay scenarios](../../../../tests/domains/features/browser-gameplay.feature), checkpoint `desktop-multiplayer.png`.

## Synthetic domain suite: share a room, or resume from an alias

Build using the skill's doctor steps, then run:

    node --test --test-name-pattern='multiplayer room uses|resumes an existing host world' tests/domains/domains.test.mjs

- In the primary hostname fixture, a host starts a free-for-all room. The lobby shows the 16-character server code. Enter the complete code in a second browser context. Verify both sides see separate HQs in the same room.
- In the `.com` and `workers.dev` fixtures, start co-op while the primary is unavailable. Reopen through that alias with `?legacy=1` after the primary recovers. Verify **Resume last world** rejoins the same room on that origin. The primary browser context must not inherit the saved host access.

Evidence: the [room Gherkin scenario](../../../../tests/domains/features/multiplayer-room.feature) and [domain suite](../../../../tests/domains/domains.test.mjs). Set `FROSTLINE_ROOM_SCREENSHOT` to a new local PNG path to retain the synthetic host lobby.

## Gotchas

The domain suite intercepts synthetic HTTPS traffic locally and uses in-memory SQLite. These checks do not prove hosted D1, real room access, transport selection, or the next candidate's capacity limit. Never capture the host token, real room code or participant data.
