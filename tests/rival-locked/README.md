# Frozen rival regression suite

The 512 original seed/opponent/layout combinations are frozen here with their
expected finish result. The currently shipped version (8c40040) reproduced
319 HQ wins, 173 timeouts and 20 losses, with the same outcome in each case.

Run from the root (four worker processes, no browser or model API needed):

```bash
node tests/rival-locked/check.cjs
```

This checks the same 170-second horizon and 100 ms integration step used by the
original overnight report. A decrease in any matchup (win → timeout/loss or
timeout → loss) fails. A timeout is a censored match, not an actual draw. The
runner executes the shipped rule and rival paths in a headless VM, omitting
render/audio and network I/O; it does not prove real-time browser parity.
The fixed browser scheduler and match controls are tested separately. Do not
silently change the inputs, time step or expected outcomes to improve a result.
