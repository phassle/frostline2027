# Frostline scripted opening lab (#16 / #17)

Local, offline game QA. No API key, browser launch, server writes, or release step. The runner takes an explicit source checkout (an unpublished staging tree can be used) and records SHA-256 for the rules files it reads. Do not mix up the historical 512-case native-vs-g3-0 benchmark with this fresh g3-0-vs-finalist experiment.

## Reproduce

From the repository root, after placing these files in `tests/ai-opening`, run with Node 24:

```sh
FROSTLINE_SOURCE="$PWD" node tests/ai-opening/opening-lab.mjs > opening-result.json
```

The checked-in, upstream-generated Microsoft TSV can also be replayed offline with an exact model/matrix SHA-256 check (replay does not launch Microsoft PICT):

```sh
node --test tests/ai-opening/gate.test.mjs
node tests/ai-opening/opening-lab.mjs --recorded-pict --check-promotion > /tmp/frostline-opening.json
```

With `--check-promotion`, a successfully measured **hold** emits the full JSON and returns exit code 2; validation/tool failures still fail normally. Do not use the promotion mode as an ordinary CI smoke test if missing evidence should not block unrelated PRs. For a fresh Microsoft PICT run, use `PICT_BIN=/path/to/official/pict node tests/ai-opening/opening-lab.mjs --require-pict`.

As a sibling staging directory, run `FROSTLINE_SOURCE=../frostline-release node opening-lab.mjs --smoke` from inside the bundle. Keep the output file outside the source tree. `--smoke` limits the search, not the fresh fixtures; it can never permit promotion. The hard ceilings are 130 simulated games for smoke and 520 for full; match timeout is 170 simulated seconds at a fixed 0.1-second tick.

If Microsoft PICT is already installed on PATH, the same command runs `pict opening-model.pict /o:2` and verifies the returned pair coverage. For mandatory real PICT, add `--require-pict`; set `PICT_BIN` to an existing executable if needed. If PICT is not installed and that flag is absent, a deterministic built-in greedy solver supplies verified pairwise coverage (the report identifies it as **not Microsoft PICT**). The runner does not fetch or install binaries. To reproduce this local test build of PICT, build the official Microsoft repository at commit `77dfe5117b8191330f842a21ce8512ed53dde948` with `make pict` and use the resulting executable as `PICT_BIN`. This new unconstrained model covers 54 valid pairs across 81 full combinations; required baseline and ablation rows are retained even if the generator did not choose them. The original issue’s exact 34-row/357-pair matrix was not available, so this is not its reproduction.

The runner verifies start budget parity including turret cost, exact starting assets, equal distance to the portfolio rings, HQ-only victory and zero scripted waves. Purchases and repairs go through the checked-out game commands; the report tracks each accepted/rejected charge, completed paid purchases vs queues still open at timeout, and health restored. Each result includes configs, opponent, seed, seat, layout, elapsed time, win/loss/timeout, final cash and HQ health. The VM adapter only replaces rendering and status side effects plus adds the experimental conditional tower anchor; it does not duplicate economy or combat. Removing source extraction properly is tracked in **#5**; adapter shifts fail fast.

## Read the release gate

- Select on tuning only: wins, fewer losses, then time on wins, using the declared mirrored tune cases. Search one-step neighbors with a four-round and hard match cap. Stop if a round adds no wins, removes no losses, and fails to save at least five seconds summed over the tied winning cases.
- Freeze the chosen policy, then test disjoint fresh seeds and scripted opponents on both seats. Seats remain asymmetric in play even though their initial turret cost is budget-adjusted. The two refinery pressure proxies are not the two original loss fixtures, which must still be recovered. A separate mandatory, mirrored known-loss gate seals two reproducible losses from the later 8c40040 screen: west seed 23810074 (historical loss in seat 1) and east seed 23819942 (historical loss in seat 0). Both must reproduce for the reference on the current checkout; neither may get worse and loss-to-timeout must not add timeouts. They are never used for selection. This separate evidence does not substitute for the unidentified originals. The other new cases are early rush, concentrated armor and split pressure (scripted proxy, not a human opponent).
- Compare later push, extending economy, earlier paid repairs and conditional refinery-side tower placement separately against the previous candidate; the tower placement comparison instead uses the same two-tower cap and unit costs with fixed placement, so only placement logic changes. An intended behavior is not a realized one: inspect completed purchases/repair receipts and per-case outcomes. Do not promote an ablation merely because it looks best on these fresh cases; get another sealed suite for that.
- Predeclared gate: at least two net improved paired results, zero paired regressions, zero newly fast losses (at or before 75 seconds), zero newly timed-out cases, positive net on the refinery cases, all economy/rules checks. Both original raid losses must also be recovered and replayed; a real browser campaign of the **finalist** must still pass before human review. These last two gates are deliberately closed until independently verified. Do not deploy from this runner.
- A timeout is a cutoff, not a defeat or stalled proof. This fixed-step harness is not shipped playback, which may tick differently. It does not replace the exact frozen 512-case parity gate or a human campaign playtest. Historical locked far-flank result for g3-0: 0 wins, 44 draws, 20 losses; market-screen: 5 wins, 59 draws, no losses. Those remain known limitations of that benchmark.

Relevant records: [#16](https://github.com/phassle/frostline2027/issues/16), [#17](https://github.com/phassle/frostline2027/issues/17), and [#5](https://github.com/phassle/frostline2027/issues/5).
