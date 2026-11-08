# Q11 — The dungeon screen

**uma-quest · Claude · L · Needs: Q9 (fights), Q10 (floors) · Unblocks: Q12's chapter ending in the boss room, Q13**

## Why

The slice's heart: five floors of the forest walked in single file, random battles that cut to a fight, HP carried
between them, Springs and waystones, chests, a visible mini-boss and the boss, and Auto-explore. A run must survive a
closed app without saving where the party stood (DN18), so save v2 holds the run's state, never its position.

## Context (read first)

- [first-slice.md](../../design/first-slice.md): Q11, R12, N7, SL11.
- [plan.md](../../design/plan.md): DN7, DN8, DN9, DN12, DN13, DN15, DN16, DN17, DN18, DN22, DN26.
- [dungeons.md](../../game/dungeons.md) (Q10's floors), [fights.md](../../game/fights.md) (carried HP, field heals),
  [world.md](../../game/world.md), [sprites.md](../../game/sprites.md), [stage.md](../../game/stage.md).
- Save v1 and its rules: [architecture.md](../../game/architecture.md) and `packages/domain/src/save/save.ts`.

## Decisions made

- **Requirements covered:** **R12** (random battles with a visible danger meter and an Encounters setting; only
  mini-bosses and bosses stand visible; Springs at the entrance and floor 3, 2 h recharge a party; waystones, a wipe
  returning to the last one; chests a party; Auto-explore stopping at mini-bosses, bosses, low HP or a fully explored floor;
  a run saved without its position) and **N7** (every save change a new version with its migration and tests; the
  production-save rules).
- **The scene:** a generated floor built by Q5's builder from the forest kit (pinned once Q7 releases; the stand-in until
  then), the party in single file (Q6).
- **Random battles (DN7, DN8):** a danger meter fills with distance walked (faster when dashing), shown as a small gauge;
  when full, a fight starts and the meter resets. Encounters **Normal** or **Half** (half the fill rate), a setting stored
  per device. Each fight's foes come from `fightSeed(dungeonSeed, floor, fightNumber)` and the floor's level.
- **Visible foes (DN9):** the mini-boss and the boss stand on their spots as foe cards (Q16's bodies, stand-ins until
  then); walking into one starts its fight; beaten, it's gone for the run.
- **Springs (DN15):** restore HP and MP and revive; each recharges 2 h after use, per party; the recharge time is saved.
- **Waystones (DN16):** touching one makes it the run's checkpoint; a wipe returns the party there restored, keeping chests
  opened and floors seen.
- **Chests (DN22):** opened once per party per run; the contents are a stand-in reward until Q17's economy (a count of
  gold and consumables).
- **Carried HP (DN12, DN13):** fights start from the run's HP and MP; between fights a pause-menu **Party** sheet shows HP
  and MP and casts the Cleric's heals with `castInField`.
- **Auto-explore (DN26):** walks toward the nearest unseen room, then the stairs down; stops at a visible mini-boss or
  boss, when any Uma's HP is under a quarter, or when the floor is fully explored.
- **Save v2 (DN18, SL11):** `run: { dungeonId, seed, floor, waystone, party: { outfitId, hp, mp, down }[], chests,
  roomsSeen, fightCount, beaten, springs: { [id]: usedAt } } | null`. **Never the position:** a reopened run starts at
  its last waystone. v1 migrates to v2 with `run: null`. Parse, migration and round-trip tests; the production-save rules
  hold (the server never writes a save; `account.updatedAt` moves only with the player's change).
- **Measured as it plays (R17):** minutes and fights per floor are recorded and synced with the measurements (a play kind
  `run`), for Q13.

## Do

1. Save v2: type, migration from v1, parse, tests.
2. The dungeon scene: floors, stairs between them, the danger meter and Encounters, visible foes, Springs, waystones,
   chests, the Party sheet, Auto-explore, wipes.
3. The run's measurements.
4. The manual: dungeons.md gains play; architecture.md save v2. Push, watch.

## Done when

- A run of five floors plays in the installed app, with a wipe and a Spring tested.
- Save v2 migrates v1 and round-trips a run.

## Deliver

Commit to `main` (`feat(dungeon): …`), delete this packet, add a Done row in [the handoff](../README.md) with the workflow
link, and log the packet's D-decision (fetch `main` first).
