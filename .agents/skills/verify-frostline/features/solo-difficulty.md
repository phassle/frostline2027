# Solo campaign difficulty

## How to get to it (user POV)

Start a new solo campaign. The briefing offers **Beginner**, **Intermediate** and **Advanced**, with **Intermediate** selected initially. In a running solo campaign, use **Pause → Difficulty → Resume**. These controls are not meant for completed games or multiplayer.

## Driving it with Chromium

At 390×844, confirm **Intermediate** is preselected. Choose **Beginner**, start the game, select units and tap the map to start the clock. Pause and change to **Advanced**. Verify only the difficulty and rival's decision interval change (four to one simulated seconds); while paused, the clock, credits, units and selection stay unchanged. Resume, confirm the clock advances, then pause and confirm **Advanced** remains selected.

Evidence: `mobile-difficulty` in the [gameplay scenarios](../../../../tests/domains/features/browser-gameplay.feature), checkpoint `mobile-difficulty.png`.

## Gotchas

Use the Pause dialog, not the Field Manual. Difficulty changes decision timing, not the strategy, economy or rules.
