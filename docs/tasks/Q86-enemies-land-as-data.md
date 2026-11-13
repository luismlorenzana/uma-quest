# Q86 — Enemies land as data

**M1 · uma-quest · Claude · M · Needs: nothing (Q16 part C and Q25 build on it) · Unblocks: every enemy batch landing with
no app release**

## Why

Real enemy art will arrive slowly, batch by batch, for 50 dungeons. The game must play fully on stand-ins the whole time,
and each enemy should appear the moment its art is published, with no code change or release. Today a dungeon's foes are
the forest's stand-ins, and the plan for real casts ([Q25](Q25-band-1-encounters.md)) keeps each dungeon's pools in
`encounters.ts`, in git, so every batch would need a commit.

## Context (read first)

- [The roadmap's principle](../roadmap.md#the-principle-the-game-is-complete-and-content-lands-into-it).
- [Q16](Q16-baseline-enemies.md) (the enemy-key format, master data's enemy family, the fight's key player),
  [Q25](Q25-band-1-encounters.md) (slots, dealt weaknesses, pools), [Q39](Q39-enemy-pipeline.md) (the batch pipeline),
  [Q34](Q34-band-1-enemies.md) (band 1's batches), uma-platform's `docs/sprites/enemy-keys.md`.
- The code: `packages/domain/src/slice/foes.ts`, `apps/web/src/fight/foeSets.ts` (stand-ins), `apps/web/src/sprites/keys.ts`.

## Decisions made

- **Every dungeon has its encounter slots from the start** (the regular pool, the Key pool, the floor-3 fight, the boss
  with two Keys, as Q25 sets them), each slot fighting a **stand-in** at the slot's full strength, so balance never waits
  on art.
- **Assignments are data:** which enemy fills which slot of which dungeon is read at run time from published data (the
  pipeline's enemy roster in master data, or an `encounters.json` in the game pack if master data can't hold it), never
  from git. An enemy's numbers come from her slot and level; her art and name from her published set.
- **Art lands per enemy:** when an enemy's keys are published her slot shows her; until then, and if her set fails to
  load, the stand-in card. Weaknesses belong to the slot (dealt per dungeon), so a face landing never changes a fight.
- **The same landing rules as the story pack:** checked on load, a bad entry skipped and named in the dev log, never a
  broken fight; the test room lists each dungeon's slots and which have landed.
- **Q25 builds on this** (its pools become data), and Q16 part C fights the forest's cast through it.

## Do

1. Domain: the slot model for every dungeon, the assignment parser, a dungeon's fights from slots plus assignments,
   stand-ins where unassigned; tests (no data, partial, bad entries).
2. Web: assignments and enemy sets loaded at run time with their fallbacks; the test room's Enemies page.
3. Preview: a dungeon on stand-ins, then one assignment with art published to a dev bucket, seen in a fight, nothing else
   changed.
4. Docs: [technical/fights.md](../technical/fights.md) (how enemies land), [game.md#stand-ins](../game.md#stand-ins).
   Delete this packet and remove its row from the roadmap; update Q25's pools to point here.

## Checks

- `pnpm lint`, `pnpm test`, `pnpm build`; the balance bar holds on stand-ins.
- Publishing an enemy batch needs no uma-quest commit.
