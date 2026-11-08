# Q8 — The fight engine

**uma-quest · Claude · L · Needs: Q1 ✓ · Unblocks: Q9 (the fight screen), Q11 (dungeon fights), Q16 (the foe contract)**

## Why

uma-rpg's fight engine is years of tuned, tested rules: thirteen classes, three weapons each, skill trees, Limit Breaks,
foe moves with charges and locks, waves, healers, and frozen replays proving old fights still play the same. uma-quest
copies it rather than rebuild it (plan Q8, NG5), owns it from the copy on (N6), and makes its first rule changes: HP
carries between a dungeon's fights and a downed Uma stays down (DN12), and heals and revives can be cast outside a fight
(DN13). It's pure domain, so it runs beside M1 and M2 (SL9).

## Context (read first)

- [first-slice.md](../../design/first-slice.md): Q8, R9, N6, N9, SL9; Q9's and Q16's needs.
- [plan.md](../../design/plan.md): DN12, DN13, DN17 (one open fight in the world), NG4 (one climb to 50).
- uma-rpg's `packages/domain/src/rpg/battle/` and the rules it imports: `rpg/rules.ts`, `kinds.ts`, `catalog.ts`,
  `class-tree.ts`, `node-identity.ts`, `skill-names.ts`, `heroes.ts`, `hero-id.ts`; its foe builder
  `rpg/campaign/enemies.ts`; `rpg/tree-view.ts` and `economy/ranks.ts` (tests read them). Their tests beside them.
- uma-rpg's `docs/game/` battle pages, for the engine's vocabulary (read, don't copy).

## Decisions made

- **Requirements covered:**
  - **R9:** uma-rpg's fight engine, copied at a recorded commit with its tests. Fights start with carried HP and downed
    Umas; heals and revives can be cast outside fights for their MP (DN12, DN13).
  - **N6:** copied at a recorded commit with its tests, never imported. **N9:** deterministic and tested, no network.
- **Calls it rests on:** SL9 (it can start now), DN12, DN13, SL8 (Q16 writes the foe contract from this packet's event
  list).
- **The copy:** uma-rpg at **35b4477** (its `packages/domain` last changed at 076d601, 2026-11-05), engine **v21**. The
  files keep their paths under `packages/domain/src/` (`rpg/…`, `economy/ranks.ts`), so a later comparison with uma-rpg is
  a plain diff. Only uma-data is imported from outside.
- **Its tests come with it.** The few that build their inputs from uma-rpg's world, balance party or Rift (thousands of
  lines of uma-rpg's economy) get those inputs **frozen**: generated once from uma-rpg at 35b4477 into a JSON fixture,
  read by a small loader, the test bodies unchanged. The frozen replays (engine v14–v20) come with their JSON; their
  regeneration code, which needs uma-rpg's world, stays behind (they are frozen by design). Anything left out is listed
  in the decision.
- **Local edits to the copy are few and marked** (`uma-quest:` comments): the foe builder's one constant from uma-rpg's
  economy (`TIER_SCALE_TENTHS`) is copied in place, and the DN12 and DN13 changes below.
- **DN12, carried HP:** `BattleAlly` gains an optional `hp`, the HP she carries in (0 = downed). Absent, she starts full,
  so every copied fight and replay plays exactly as before. A downed Uma starts at 0, can't act, and stands only when
  revived. A fight where every Uma is down is refused (the party has wiped; DN16 sends it to its waystone). MP already
  carries (`mp`). `fightCarry(state)` reads each Uma's HP and MP after a fight, for the run to keep.
- **DN13, out-of-fight heals:** `fieldSkills(party, casterId)` lists a Uma's loadout skills whose support mends or
  revives; `castInField(party, casterId, skill)` casts one: it pays the skill's MP and applies only its mend and revive,
  through the engine's own support code (the same amounts, the v21 rescue floor, the first downed Uma raised at a quarter
  of her HP × her heal boost). No hits, Barriers, drains, statuses or Regen outside a fight. Pure and tested.
- **The events the screen must draw** (for Q9 and Q16): a list in the manual of every cue kind the engine emits, with
  what triggers it and its fields, so Q9 draws each one and Q16's foe contract covers a foe's side.
- **Export:** `@quest/domain/fight`, a subpath export, so Q9's lazy fight chunk imports the engine and the main bundle
  never does.
- **Out of scope:** uma-quest's own classes, growth and balance (Q17's design spec); Job Points (DN11); weapon materials
  (DN20). The engine keeps uma-rpg's tiers and Class Ranks until Q17 decides.

## Do

1. Copy the engine closure and its tests at 35b4477, the foe builder, `tree-view.ts` and `economy/ranks.ts`.
2. Freeze the world inputs the copied tests need (a script run in uma-rpg, output into a fixture here), and the replays'
   JSON with load-only loaders. All copied tests pass.
3. DN12 and DN13, with new tests.
4. `@quest/domain/fight`; the manual's `docs/game/fights.md` (the engine, its versions, carried HP, field casting, and
   the event list) with its page.
5. Push, watch the deploy. Check the **Update ready · Restart** prompt Q14 left for a second deploy.

## Done when

- The copied tests pass, and new tests cover DN12 and DN13.
- Nothing imports from uma-rpg (`grep -r uma-rpg packages/` finds only comments and the recorded commit).
- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS unchanged (the engine isn't in it).

## Deliver

Commit to `main` (`feat(fight): …`), delete this packet, add a Done row in [the handoff](../README.md) with the workflow
link, and log the packet's D-decision (fetch `main` first).
