# Q20 — Save v4

**uma-quest · Claude · M · Phase 5, B1 · Needs: Q19 (growth's rules) · Unblocks: Q22, Q24, Q26, Q27, Q30**

## Why

Save v3 holds one party's run, a purse, a bag and the stand-in chapter. Band 1 needs the whole game in the save: each
traveler's level, EXP, Job Points, classes and gear; up to 20 parties, each with its own run, Springs and chests; the
materials; and each dungeon's shared map. This packet makes save v4, migrates the live save into it without losing
anything, and turns on growth: fights now pay EXP and JP to the travelers, and levels arrive mid-run.

## Context (read first)

- The spec's [part 6](../../design/spec/06-save-and-screens.md) §1 (SP62–SP68) and [its page](../../design/spec/previews/06-save-and-screens.html);
  [part 2](../../design/spec/02-growth.md)'s SP18–SP20 (earning); [part 3](../../design/spec/03-dungeons.md)'s SP34, SP36
  and SP38 (Springs, runs, seeds and chests).
- The game as built: [architecture.md](../../game/architecture.md#the-save) (saves v1–v3, sync, backups); D22 and D23.
- The code: `packages/domain/src/save/save.ts` (v3, `migrateV1`, `migrateV2`, the parsers), `slice/run.ts`,
  `slice/items.ts`; `apps/web/src/save/game.ts` (`saveRun`, `changeSave`, the 3 s sync); `apps/api`'s save service and
  its backup tests; the web's dungeon, town and map screens.
- **CLAUDE.md's production-save rules:** never move `save.account.updatedAt`; never write into a save from a server; a
  stale server date means stop and ask.

## Decisions made

- **Requirements covered:** SP62–SP68, and earning (SP18–SP20) going live.
- **The shape is part 6's** block, exactly: `version: 4`, `account`, `gold`, `bag`, `materials`, `travelers`, `parties`,
  `active`, `story: { flags, places }`, `dungeons`. Every key strict, every id a short string, every number whole and
  bounded, as v1–v3 are. Materials are empty until Q26 drops them; `dungeons[...].claimedBy` and `register` until Q26
  sets them.
- **Travelers are stored once touched** (SP63): `travelerOf(save, outfitId)` returns her entry or the default (Lv 1, her
  Way's class at Rank 10, G0 weapons and armor, story `{ done: 0, open: false }`, empty path). Her Way comes from her
  outfit's calling in master data, which the web passes in.
- **The migration, v3 → v4** (SP67), with v1 and v2 going through it:
  - `account`, `gold` and `bag` kept as they are; **`account.updatedAt` never moves**;
  - batch 1's five become travelers at Lv 1 in their Way's class (as the slice's party), G0 gear;
  - one party `p1`: the five in the slice's order, led by v3's `leader` or else the Warrior (106801), `at` the Warrior
    town or, with a run open, its dungeon;
  - an open v3 run moves to `p1` as it is, keeping its own `seed` until it ends (its chests and rooms stay on the run);
    each Spring's last use moves to `p1.springs`;
  - ids renamed: `warrior-town` → `warrior-1`, `forest` → `warrior-1a`, in `places` and the run;
  - the stand-in chapter's state stays as its flags (they're flat, not per lead: per-lead flags start with character
    chapters in Q30); `story.chapters` goes;
  - `active` = `p1`; `materials` and `dungeons` empty.
- **The server backs up** a stored v3 document to `saveBackups/{uid}-v3` on the first v4 write, as for v1 and v2, tested.
  No server ever writes into a save.
- **Runs belong to parties** (SP36): `saveRun` becomes the active party's; one open run a party; the dungeon and town
  screens read and write the active party. Springs recharge per party (SP34); a new run's chests are the party's, opened
  for good, and its rooms seen go to the dungeon, shared (SP38).
- **The forest's fixed seed:** `warrior-1a` gets one seed in its data, so every new run walks the same five floors; Q24
  adds the other nine dungeons' seeds.
- **Each traveler on her own outfit** (moved here from Q19, D28): the party in fights is built by Q19's `travelerAlly` from
  her outfit's base stats at her starting stars (`stats.star<rarity>`) and growth rates (`growthRatePercents` ÷ 100) in
  master data's `outfits` set, which the web already reads; the run's functions take the travelers instead of a level.
- **Growth goes live:** after every won fight, each standing Uma earns `fightExp` and `fightJp` (Q19) into her traveler
  entry; a level gained raises her current HP and MP by the gain (SP19); a wipe keeps what was earned (SP35). The party
  in fights now stands at **each traveler's own level** with her own class and rank, her gear at G0 until Q29's smith.
  A small level-up line shows on the field.
- **The inn's Rest** rests the active party's run; **Who leads** sets `p1.leader`. Parties beyond `p1` arrive with the
  party menu (Q27).
- **Not in this packet:** spending JP and changing classes (Q28), the party menu (Q27), claims and registers (Q26), the
  smith (Q29).

## Do

1. Domain: the v4 types, `newSave` at v4, the strict parser, `migrateV3` (and the chain from v1), `travelerOf`, party and
   run helpers; tests for every key's bounds, every refusal, and each older version (v1, v2, v3) migrating into the same
   shape with `updatedAt` unchanged.
2. Domain: earning after a fight (EXP, JP, levels mid-run) on the run's party, with tests: a fight at the party's level,
   the catch-up, the downed earning nothing, a level gained mid-run raising current HP and MP.
3. API: the v3 backup on the first v4 write, tested beside v1's and v2's; the save's size check (a full 100-traveler,
   20-party save under 64 KB, far under Firestore's 1 MB).
4. Web: the store over the active party; the dungeon, town, inn and map screens on it; the renamed ids; the level-up
   line. Check in the preview: a v3 save (with an open run) loads as v4 with the run intact; a forest run pays EXP and
   JP; a level-up mid-run; reload, and it's all kept.
5. The manual: [architecture.md](../../game/architecture.md) (save v4, the migration), [dungeons.md](../../game/dungeons.md)
   (fixed seed, per-party Springs and chests, growth after fights), [town.md](../../game/town.md) (the inn), and their
   pages.

## Done when

- `pnpm lint`, `pnpm test` and `pnpm build` pass; main JS under 180 KB.
- Every older save version migrates in tests with `updatedAt` unchanged, and the server's v3 backup is tested.
- In the preview, a v3 save with an open run comes through whole, and fights pay EXP and JP that survive a reload.
- After the deploy, production's own save loads as v4 on the next open (the owner's phone, no step needed from the
  owner), the backup `saveBackups/{uid}-v3` exists, and `updatedAt` is unchanged; read with the scoped gcloud, never
  written by hand.

## Deliver

Commit to `main` (`feat(save): …`), watch the deploy, check the live backup, then delete this packet, add a Done row in
[the handoff](../README.md), and log the packet's D-decision (fetch `main` first).
