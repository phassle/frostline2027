# Portfolio campaign

Fresh matches on the Frostline home link use the portfolio campaign. `?portfolio=1` remains a valid play link; `?portfolio=0` opens the classic campaign. Older saved worlds retain their original rules, and the delivery preview and free-for-all are unchanged. Portfolio snapshots retain the race on reload and share host state with guests.

- Both sides use the same Markets/Product/DockIQ prices, work, rewards and combat-unit occupation rules. DockIQ moves to the contested middle (−26, −3), needs two friendly units to fund/complete, and one enemy contests it.
- A completed site only pays if you hold it. Keep a combat unit or intact outpost in the ring with no enemy combat units inside. Reclaiming a ring resumes recurring income only. Completing and holding all three simultaneously wins; HQ destruction still works.
- Guard a completed, uncontested ring and click **Outpost at [site] ◆ 110**. This buys one unarmed 180 HP structure at a legal spot inside that ring. Its construction is instant at placement, like other campaign buildings. It does not pay extra income, fund deals, or lift any other building placement restriction. An enemy combat unit freezes income. Destroying the outpost with no friendly guard loses control.
- In the portfolio campaign only, the original scripted free combat waves are disabled. The rival uses earned credits for normal construction and production, keeps objective/guard crews, and requires at least two completed, paid combat units in its raid lineup. Base parity is not claimed: the current main's original starting structures remain asymmetric.
- No production actions or persistent changes were taken in testing. Browser local fixtures seed controlled positions to test actual click and combat paths; not live end-to-end difficulty play.

## Checks

```sh
node rival-portfolio-test.cjs
node simulation.cjs && node test.mjs && node score-test.cjs
bash scripts/build.sh && node scripts/validate-artifact.mjs
CHROME=/path/to/chrome PUPPETEER_CORE=/path/to/puppeteer-core node browser-smoke.cjs
```

Local current-main base: `88c19d5`. For scripted before/after pacing, populate `../frostline-rival-main-baseline/client` with that exact unmodified revision, then run `node compare-pacing.cjs > pacing-results.json`. Treat these short and intentionally simple fixtures as evidence about implementation, not a balance guarantee.
