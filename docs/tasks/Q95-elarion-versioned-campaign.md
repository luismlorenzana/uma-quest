# Q95 · Elarion versioned campaign runtime

**Start here.** Replace Elarion’s direct dependency on the Flintmere fixture tables with a versioned campaign input that can load an authored graph through the installed title’s Elarion entry. Preserve Flintmere as a supported fixture and compatibility reference. [Coordination plan](../three-game-rollout.md) · [Current Elarion architecture](../technical/elarion.md)

## Build

- Trace the compiled actor, opening, dialogue, project, company and encounter definitions into `applyCommand`, the UI and the Dexie transaction. Move them behind one typed, validated campaign input. Keep authored scene/page format separate from reducer effects. Define a narrow admitted set of authored outcome and encounter references. Stable IDs connect scenes, seats, districts, and outcomes with validated chapter dependencies.
- Add the Elarion-specific manifest reader and authenticated release selection using the existing Quest content facilities. Represent fixtures and authored candidates explicitly. Keep the fixture playable when there is an explicit fixture entry or a matching old profile. Surface a missing or invalid authored pack clearly. Keep Concord’s story pack reader and sync separate.
- Store a stable profile identity and immutable content reference. Read the existing Flintmere v1 save on its known fixture input. Reopen paused choices and encounters using their recorded release/fixture. Compare expected revision and commit the campaign result, cursor, cost and receipt in the same transaction. Demonstrate a safe idle adoption only for a verified compatible mapping. Preserve a prior playable profile and reachable archive for incompatible inputs.
- Hand Q96 the district, chapter, dialogue choice and encounter interfaces. Hand Q97 the pack and validator, fixture and authored selection distinction, retained-release rules, and readback evidence requirements. Q95 owns changes to the core reducer boundary and Elarion’s save and load plumbing until the contract lands.

## Acceptance

- Run the entire Flintmere path on the versioned fixture. Cover both defense routes, a recovery, replay equality and an old v1 save. Stage an invented second release, reject missing dependencies or actor/battle links, and verify two tabs cannot settle the same cost or reward.
- Reopen the same choice and tactical input after a candidate supersedes their release. Verify both a compatible and an incompatible successor, with separate Concord and Elarion profile behavior. Exercise the normal title route with fixture/authored labeling in automated checks.
- Return the tested implementation commit, input contract, reader/writer ownership, and the synthetic selection/compatibility receipt. Start before QS1 acceptance with invented data.

[Campaign reducer](../../packages/domain/src/elarion/campaign.ts) · [Fixture definitions](../../packages/domain/src/elarion/data.ts) · [Elarion save transaction](../../apps/web/src/elarion/save.ts)
