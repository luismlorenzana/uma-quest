# Q91 — Wave 1's chapter 1s, as scenes, into the game

**Story session · uma-quest (private content) · Claude · L · Needs: nothing for 1068; [Q54](Q54-wave-1-tournament-shape.md)
for 1067, 1129, 1115 and 1134 · Plays in the game once the game session builds [Q63](Q63-chapters-and-quest-log.md) ·
Unblocks: the first real chapters in the game, and the next chapters the same way**

> The story session's own packet: the story side of [Q89](Q89-story-chapters.md). The bridge is built (the Story
> Sandbox's SB34): a chapter marked `scripted` goes to the game as Q89's file. This packet writes the first ones.

## Why

The game reads chapters from the story pack, one at a time, in any order. But no story has scenes yet: all 100 are at
outline or bible depth, or placeholders, and the racing-shape scenes were cleared when the stories moved to the
tournament shape. Wave 1's chapter 1s come first: they're the first chapters a player meets, each in her Way's band-1
town on that town's junior crown. 1068 is the prototype and is already on the new shape, so she goes first, and the
other four follow as Q54 rewrites them.

## Context (read first)

- [story-sandbox.md](../design/story-sandbox.md): the script format (SB11) and its section on scenes bound for the game
  (SB34): `chapter`, `place`, `trigger`, and `scripted` on the chapter.
- [Q89](Q89-story-chapters.md#what-the-story-session-sends-and-asks): what the file carries and what the game is asked
  for. Until the game builds those asks, a boss's or a townsperson's line plays as narration, so a chapter reads best
  when the Umas carry the talk.
- Each story's bundle (`content/stories/bundles/<hero>.json`, private): chapter 1's outline (title, town, boss, career
  beat, tourney, beats), the boss's tie, the extras.
- The World page (`pnpm stories`): the town's look, its two dungeons, the tourney's line.
- The archived racing scenes (`content/stories/archive/2026-11-10-racing/`): keep what still serves.

## Do

1. **1068's chapter 1 first,** in her bundle's `scenes`, each with `chapter: 1` and a `place`. The shape the game plays
   well:
   - the opening at the town's chapter marker;
   - the way into the dungeon (on arriving);
   - the holder at the boss, a `boss` step first;
   - the return to town (on arriving).
   That's four to six scenes, about ten to twenty-five steps each. Name a `trigger` only where the default doesn't fit.
   Lines stay within 160 characters (the game splits longer ones). Use the steps the game plays first (`line`, `emote`,
   `narrate`, `title`, `boss`) over `walk`, `face` and `camera`, which need tiles the sandbox doesn't place yet.
2. **The owner reads it** in the sandbox's player, and every note in `reviews.json` is a must-do. Then mark chapter 1
   `scripted: true`, run `pnpm stories:export-game`, check the file with the game's step reader (`looseSteps`), run
   `stories:publish-game`, and back up `content/stories/`.
3. **The other four** (1067, 1129, 1115, 1134) the same way, each once Q54 has put her on the tournament shape.
4. Note anything the game would need to play a scene better as an ask in
   [Q89](Q89-story-chapters.md#what-the-story-session-sends-and-asks), never as a change to the game's code.

## Done when

- Five chapter files are live in the story pack (`1068-1`, `1067-1`, `1129-1`, `1115-1`, `1134-1`), and the sandbox
  shows no checks on them.
- The owner has read each one.
- No name or story text is in git, and `pnpm test` passes.

## Deliver

Content stays private. The docs go to `main` (`docs(stories): …`): ST9 in [story-sandbox.md](../design/story-sandbox.md)
and its page, [the roadmap](../roadmap.md#the-story-sessions-own). In the same commit, delete this packet and its row,
and write the next one ahead (wave 1's chapter 2s, or wave 2's chapter 1s). Ask the owner in one line to read the
chapter in the sandbox, and to play it once the game plays chapters (Q63).
