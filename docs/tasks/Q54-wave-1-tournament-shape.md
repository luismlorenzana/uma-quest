# Q54 — Wave 1 on the tournament shape

**M2 · uma-quest · Claude · L (private content, maybe a sandbox tweak) · Needs: Q60 (a story's home comes from her class
tag); the owner's read of the World page and 1068's new road, or the owner's go (ST6b) · Before: the other fifteen (ST8)
and scenes on the new shape (ST9) · Unblocks: wave 1's chapter 1 scenes on the new shape (Q69)**

> **The story session's own.** Written before the owner gave the story session full autonomy (2026-11-13): it's that
> session's note to keep, change or drop, not a requirement from the game. What the game reads is
> the story pack's cast file and opening ([story.md](../technical/story.md#the-story-pack); both landed 2026-11-13) and
> [Q89](Q89-story-chapters.md).

> Written from [the Story Sandbox design](../design/story-sandbox.md), step ST7.

## Why

The stories are on the tournament shape (SB17–SB24): no racing; every real race a tourney under its real name,
held as a pass of arms through a dungeon; chapter 1 the junior circuit, chapter 2 the career's climax, chapters 3–5 new
stories. 1068 is the prototype, already rewritten. Wave 1's other four (**1067, 1129, 1115 and 1134**) are next, because
the game needs wave 1's chapter 1s first. Two of them share 1068's world: 1067's climax is the 2016 Arima Kinen it won
against 1068, which 1068's chapter 2 already tells from the other side.

## Context (read first)

- [story-sandbox.md](../design/story-sandbox.md)'s section on the tournament shape and the world pack, calls
  SB17–SB24, and the World page (`pnpm stories`): the circuit, the towns, their dungeons.
- The owner's notes: `content/stories/reviews.json` (private). **Every note is a must-do or a must-answer**, on the
  shape, on 1068, and on the world pack's names.
- 1068's bundle: the shape to match (chapters 1–2 with `tourneys` and career beats, the holder as each chapter's boss,
  the inserts; chapters 3–5 new; the bible's background, objectives and career echoes updated; scenes cleared).
- The four racing drafts and their 21 archived chapter 1 scenes (`content/stories/archive/2026-11-10-racing/`): keep
  what still serves, rewrite the rest.
- The story rules that hold here: no traveler dies or is maimed in her story (a real horse's fatal or career-ending
  injury becomes a trial she survives); career beats come from her real career, checked against public records; chapter
  1 starts in her Way's band-1 town and its dungeon is one of band 1's ten, chapters 2–5 in any town of their band; rivals
  fight only from chapter 2 on; and a chapter's boss takes the dungeon's boss room while she leads
  ([the roadmap](../roadmap.md#the-design-still-to-build)).

## Do

1. Apply the owner's notes first: to the shape, the sandbox (a code change), the world pack, and any story named.
2. Rewrite 1067, 1129, 1115 and 1134 on the tournament shape: `shape: tourney`; chapter 1 in her Way's band-1 town (her
   Way from her class tag) on that town's junior crown or trial; chapter 2 on her real career's climax in the band-2 city
   that holds it; chapters 3–5 new stories through her theme. Recast boss roles and ties where the shape needs it (a
   holder for chapters 1–2).
3. Plan the band-2 spread for all twenty now, since chapter 2's city follows the climax tourney: at most four stories a
   city (SB16), and the crossings that share a tourney share its city. Record the plan, by story id, in
   [story-sandbox.md](../design/story-sandbox.md) and the commit message.
4. Update each bible (background, objectives, career echoes) to the new shape; clear the racing-shape scenes.
5. The sandbox shows no checks on any story and none across them.

## Done when

- Wave 1's five are on the tournament shape at bible depth, with no checks.
- No name or story text in git (`scripts/check-private-content.test.mjs` passes); `pnpm test` passes.

## Deliver

Code changes, if any, to `main` (`feat(stories): …`); content stays private. In the same commit delete this packet and
remove its row from [the roadmap](../roadmap.md#the-story-sessions-own); write the next packet ahead (wave 1's
chapter 1 scenes on the new shape, or wave 2's rewrites), and ask the owner in one line to read wave 1's new roads.
