# Start practice difficulty from the node's status

Status: ready-for-agent

## What to build

`controlsAfter` replays the session's outcomes from `{ combined: 1, cue: 'familiar', constraint: null }` every time. A learner whose nodes are `automatic` spends three prompts climbing back to where they already were. That is expertise reversal working against them.

In `learner/practice.ts`:

- `startControls(status, constraints, maxCombined): Controls`:
  - `taught`, `recalled`: `combined 1, familiar, no constraint`
  - `transferred`: `combined 1, new, no constraint`
  - `automatic`: `combined min(2, maxCombined), new`, the first course constraint if there is one
- `controlsAfter` takes the start as a parameter and replays outcomes from it. Two failures can still ease below the start.
- `nextPrompt` takes the start from the status of the first due node (`pool[0]`). For `--nodes` (a learner's own problem), use the lowest status among those nodes.

## Acceptance criteria

- [ ] With an `automatic` node first in the pool and no outcomes yet, the first tag has `cue=new` and `combined=2` (when two nodes are due).
- [ ] With a `taught` node first, the first tag is unchanged from today.
- [ ] Two failures from an `automatic` start ease one control, as the existing ladder does.
- [ ] Existing `practice.test.ts` cases still pass, or are updated with the reason stated in the test name.

## Blocked by

02 (same file)

## Comments
