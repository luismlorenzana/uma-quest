# Q50 — Scenes: wave 1's chapter 1s

**uma-quest · Claude · L (private content, maybe a sandbox tweak) · Needs: the owner's read of wave 1's five bibles,
or the owner's go (ST4) · Before: moving the chapters into the game's files, with the game packet for the script steps
the owner liked · Unblocks: band 1's story, the first chapter every wave-1 traveler plays**

> Written 2026-11-10 (D43) from [the Story Sandbox design](../../design/story-sandbox.md), step ST4.

## Why

Every story is at bible depth (D43), so dialogue can start. The game needs wave 1's chapter 1s first (CM23, CM35: band 1
with wave 1's chapter 1s). Wave 1 is D5's batch 1: **1068, 1067, 1129, 1115 and 1134**. D37 wrote one chapter 1 scene
each for the first four (`c1-promise`, `c1-gallery`, `c1-placed`, `c1-marsh`); 1134 has none. A chapter runs 20–40
minutes of play (setting.json's modes), so a chapter 1 is several scenes, not one.

## Context (read first)

- [story-sandbox.md](../../design/story-sandbox.md), calls SB1–SB16: the script format (SB11) and the sandbox's player
  (`pnpm stories`, then a story's Scenes tab).
- The owner's notes: `content/stories/reviews.json` (private). **Every note is a must-do or a must-answer.**
- The five bundles: each hero's bible, her chapter 1 outline (town, boss, career beat, beats) and the boss's entry
  (voice, fight, fate); `extras` for townsfolk. D37's scenes are the voice and length to match.
- [docs/game/story.md](../../game/story.md): the steps the game's runner plays today (line, emote, walk, face, camera,
  wait, flag) and the 160-character line limit.
- [campaign.md](../../design/campaign.md)'s CM7 (five chapters, no branches), CM13 (no traveler dies or is maimed) and
  CM23 (chapter 1 in her Way's zone-1 town).

## Do

1. Apply the owner's notes first: to the format and the sandbox (a code change), and to any story named.
2. For each of the five, write chapter 1 in full: one scene a beat (five or six scenes), keeping and extending D37's
   scene where it fits, the boss scene with its `boss` card, and the chapter's last scene setting up chapter 2.
3. Prefer the game's seven steps; use the sandbox-first ones (title, narrate, thought, flashback, letter, choice, boss,
   stage) where they earn their place, and note in the decision which ones the five chapters lean on.
4. Every `line` at most 160 characters; every speaker in her scene's cast; no traveler dies or is maimed.
5. Play every scene through in the sandbox. It shows no checks on any story and none across them.

## Done when

- Each of the five has a full chapter 1 that plays end to end in the sandbox, about 25 scenes in all.
- No name or story text in git (`scripts/check-private-content.test.mjs` passes); `pnpm test` passes.

## Deliver

Code changes, if any, to `main` (`feat(stories): …`); content stays private. Delete this packet, add a Done row in
[the handoff](../README.md), log the D-decision (fetch `main` first), write the next packet ahead (the game packet that
moves these chapters into the game's files, or wave 1's chapter 2s, whichever the owner's notes point to), and ask the
owner in one line to play the five chapters in the sandbox.
