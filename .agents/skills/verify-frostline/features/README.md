# Frostline deterministic browser feature map

These are current user-facing journeys. Use the [verification skill](../SKILL.md) to launch the assembled local Worker and verify the corresponding evidence.

| Player feature | Entry and evidence |
| --- | --- |
| [Cinematic opening and briefing](opening-and-briefing.md) | Normal URL without a query string; `opening-390x844` and `opening-1280x800` |
| [Mobile Field Manual](field-manual.md) | In-game Help; `mobile-manual-320x568` and `mobile-manual-390x844` |
| [Solo difficulty](solo-difficulty.md) | Briefing and Pause; `mobile-difficulty` |
| [Desktop FPV](fpv.md) | In-game FPV and F; `desktop-gameplay` |
| [Multiplayer lobby, share and resume](multiplayer-lobby.md) | Offline lobby within `desktop-gameplay`; separate synthetic room-sharing and alias-resume fixtures |

The [main Gherkin file](../../../../tests/domains/features/browser-gameplay.feature) indexes the six gameplay traces and their screenshots. The separate [Mobile HUD and Mobile Radar checks](../../../../docs/testing/README.md#related-mobile-browser-checks) are not duplicated by this feature map. For **unreleased** multiplayer controls, see the [candidate checklist](../plans/multiplayer-release.md).
