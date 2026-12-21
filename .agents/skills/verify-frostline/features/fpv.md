# First-person view

## Sub-features

Enter FPV from the ordinary game view and return by keyboard.

## How to get to it (user POV)

Dismiss the tutorial, then click **FPV**. Press **F** to return to the overview.

## Driving it with Chromium

At a desktop viewport, click **FPV**. The combat reticle becomes visible and the button reads **Overview**. Press F, confirm the reticle hides and the button once again reads **FPV**.

Evidence: `desktop-gameplay` in the [gameplay scenarios](../../../../tests/domains/features/browser-gameplay.feature), checkpoint `desktop-fpv.png`.

## Gotchas

Start with the default selected troops or an unlocked combat unit. Dismiss dialogs and unpause before testing the keyboard shortcut. Reticle and control state are checked together so a button-label change alone cannot make the test pass.
