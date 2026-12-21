# Field Manual

## Sub-features

Help opens at the top. The heading and first instructions fit without scrolling. A keyboard can reach and activate Resume.

## How to get to it (user POV)

Open the game, dismiss the tutorial and tap the **?** button.

## Driving it with Chromium

At 320×568 and 390×844, tap Help. Confirm the whole **Field manual** heading and first **Protect your HQ** paragraph are inside the visible dialog; the heading names the dialog and gets focus. Tab to **Resume**, then press Enter. The game reappears and focus returns to Help.

Evidence: `mobile-manual-320x568` and `mobile-manual-390x844` in the [gameplay scenarios](../../../../tests/domains/features/browser-gameplay.feature).

## Gotchas

Check the heading before pressing Tab: focusing the bottom button intentionally scrolls the long manual. A heading present in the DOM is not proof it is visible.
