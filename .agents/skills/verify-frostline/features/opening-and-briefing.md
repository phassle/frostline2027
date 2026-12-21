# Cinematic opening and briefing

## How to get to it (user POV)

Open the main game address without a query string. The poster leads to the delivery scene; choose **Start game** for the briefing.

## Driving it with Chromium

Run the gameplay journeys at 390×844 and 1280×800. Confirm the poster image loads before briefing. On mobile choose **Play with sound** and check **Sound on**. The harness releases the game's own poster transition callback. Check the delivery canvas is visible in its same-origin frame; click **Start game**, verify the frame closes and the address is unchanged. Check **Intermediate** is selected, **Next** opens **Take command**, **Back** returns to **Cold Pass**, and skipping the tutorial reveals the game controls.

Evidence: `opening-390x844` and `opening-1280x800` in the [gameplay scenarios](../../../../tests/domains/features/browser-gameplay.feature), with poster, delivery and briefing stills for each viewport.

## Gotchas

The released callback is a deterministic checkpoint, not a measurement of how long the poster stays on screen. The sound button label does not prove that the browser played audible audio.
