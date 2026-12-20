## Summary

What changed for a player or maintainer? Use a short diagram, diff sketch or
flow when it clarifies the change.

## Test scenarios

Link any added or changed Gherkin scenarios and the matching browser journey.
If there is no player-visible change or scenario update, say so.

## Evidence

- **Before:** Link a screenshot, output, or failing test when available.
- **After:** Link the matching screenshot, output, or passing test.

For a player-visible change, embed relevant screenshots inline and link to
the Browser gameplay check for that revision's screenshots and action trace.
Use screenshots from synthetic or approved test data, never private session data.
If no screenshots apply, say why. Label checks that have not run yet.

## Merge danger

- **Door:** One-way or two-way. Say how the change can be rolled back, if relevant.
- **Blast radius:** Which players, modes, data, or automation are affected?
