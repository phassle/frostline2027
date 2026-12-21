# Verify the next multiplayer release

**Plan, not release evidence.** The current baseline map confirms ordinary synthetic room sharing and same-origin alias resume. It does not claim that relay-only play, the eight-person cap, or the new snapshot and command checks are live or passing.

## Record the exact candidate

Use a fresh checkout; record separately the baseline and candidate commit, Chromium version, test command, and artifact root. Run the same gameplay evidence suite and domain checks on the candidate as on the baseline. Use real UI inputs into the assembled Worker with only disposable SQLite fixtures. Do not use production, player sessions, credentials, or external traffic to qualify this change.

## Candidate gates

| Behavior | Local evidence required |
| --- | --- |
| Normal new room and join | Host and guest start free-for-all using its displayed 16-character code. Both see separate HQs. Send a normal move order and observe its effect in the two browsers. Start and join a separate co-op game as a second mode check. |
| Relay-only transport | Instrument browser peer-connection creation and fail the two-client journey if it attempts any direct peer connection. It shows useful guest input and advancing host state through the existing relay, not only a lobby connection. No P2P indicator or negotiation data is exposed. |
| Capacity and rejoin | The local admission test shows at most seven guests plus host, even for simultaneous admissions. In a full local fixture another guest sees a clear room-full message and no extra HQ appears. The original guest can rejoin its seat. Verify inactive co-op seats can be reclaimed, while occupied arena seats and older valid saved rosters are not erased. |
| Snapshot and command compatibility | Local schema tests pass on normal world data, stacked perks, finished results and old saves. An invalid snapshot leaves the last good world intact. Valid move, train and map controls still reach the host; bounded input carries only the expected game fields and a guest's view does not identify other lock owners. |
| Regression and outage | Existing opening, difficulty, Field Manual, FPV, browser-radar and mobile HUD jobs stay green. A failed room creation still preserves solo state. Existing aliases still reopen their correct saved worlds. If hosted verification is not authorized or run, call it unverified. |

Use the test code and scenario names that actually exist on the candidate branch. Retain the selected local/CI screenshots and exact action traces; state separately what the browser, SQLite and hosted service did and did not verify. Keep pending or failed gates visible, and do not update the current map until the candidate is verified and shipped.
