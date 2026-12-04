# CIV Genesis V7 — experimental discovery engine

This first vertical slice evolves executable delivery-ranking programs, not just parameters. It is opt-in: the shipped game and CIV V6 keep their original behavior unless a caller explicitly supplies a validated delivery program.

## Model

The restricted stack language has four observations (fill, distance, count, site), bounded constants and arithmetic. The interpreter cannot access the host, mutate inventory, create goods, alter the evaluator or run arbitrary code. The native dispatch still checks demand, stock, capacity, routes and carrier availability. Construction retains priority. Mutations replace instructions, insert operations, concatenate programs or restart; the archive keeps candidate IDs, source firm, possible parent donors, utility and program. Research budgets count experiments; these are not CIV V6 currency or actual physical researchers.

## Run

Install the repository's normal dependencies. Prepare three JSON files, each containing an array of objects with name, charter (the original founding charter), and snapshot (the native headless snapshot). Use distinct names and distinct saved worlds; preferably different seeds and geometries. Take snapshots at equivalent points before food shortages. Do not reuse a holdout to tune the model.

    pnpm install
    node --experimental-strip-types --test test/genesis.test.ts
    node --experimental-strip-types scripts/genesis.ts train.json validation.json holdout.json 12 30 1 > genesis-report.json

Seconds must be a multiple of five, between 5 and 600. Each experiment restores a fresh world and measures resident-weighted coverage every five seconds, worst observed coverage, survival and treasury. A validation candidate must improve the combined coverage metric without reducing worst coverage or final treasury in any validation world. Only one selected candidate can be tested on holdout, and a non-passing report exports no program. These criteria are conservative, not a statistical proof of novelty or generalization. The policy can only rank feasible delivery destinations, not redefine physics.

For adoption in a separate headless runtime, pass withDeliveryProgram(resolveRules(), report.program) as the rules option, using the same charter and snapshot. The rule is outside the native snapshot: save the program alongside the snapshot to reproduce an experimental runtime.

## Limits and next steps

This is not yet an autonomous civilization, open-ended science, a materials simulator or an external discovery. V6 firms are not wired to this research budget; the archive is per-run JSON and not yet an institutional market. External benchmarks, independently randomized event streams, robust statistical evaluation, richer observations, native in-world adoption and cross-generation licensing are later work. Native randomness can diverge after an intervention; interpret outcomes as paired runs from identical initial states, not identical future shocks. A different program is not necessarily a novel behavior. No claim of improvement is made without the experiment report.
