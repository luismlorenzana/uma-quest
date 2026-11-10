# Q51 — Scenes: wave 1's chapter 2s

**uma-quest · Claude · L (private content, maybe a sandbox tweak) · Needs: the owner's play of wave 1's chapter 1s, or
the owner's go (ST4) · Before: wave 1's chapter 3s; the game packet that moves the chapters into the game's files ·
Unblocks: band 2's story**

> Written 2026-11-10 (D44) from [the Story Sandbox design](../../design/story-sandbox.md), step ST4.

## Why

Wave 1's chapter 1s are written in full and played (D44, Q50). Chapter 2 is the next band the game builds (CM35: bands
2–5 with wave 1's chapters 2–5). Wave 1 is **1068, 1067, 1129, 1115 and 1134**; their chapter 2s are in the towns `mage-2`,
`warrior-2`, `spellblade-2`, `healer-2` and `warrior-2` (D39). D37 wrote one chapter 2 scene for 1067 (`c2-witch`) and one for
1129 (`c2-speech`); the other three have none. 1067's and 1134's chapter 2s share a town but not a race.

## Context (read first)

- [story-sandbox.md](../../design/story-sandbox.md), calls SB1–SB16, and the sandbox's player (`pnpm stories`).
- The owner's notes: `content/stories/reviews.json` (private). **Every note is a must-do or a must-answer**, including
  any pick of script steps for the game.
- D44's chapter 1s: the shape to match (four or five scenes a chapter: the opening, the approach and boss card, the
  aftermath, the hook into the next chapter), each chapter's last scene setting up the next.
- The five bundles: each hero's bible, her chapter 2 outline and its boss's entry (voice, fight, fate).
- [docs/game/story.md](../../game/story.md): the game's seven steps and the 160-character line.
- [campaign.md](../../design/campaign.md)'s CM7 (no branches) and CM13 (no traveler dies or is maimed).

## Do

1. Apply the owner's notes first: to the format and the sandbox (a code change), and to any story named.
2. For each of the five, write chapter 2 in full: four or five scenes, keeping and extending D37's chapter 2 scene where
   there is one, the boss scene with its `boss` card, the last scene setting up chapter 3.
3. Where a chapter 2 shares a town, a race or a person with another story's (the World page's town table, the
   crossings), keep both stories in step.
4. Every `line` at most 160 characters; every speaker in her scene's cast.
5. Play every scene through in the sandbox. It shows no checks on any story and none across them.

## Done when

- Each of the five has a full chapter 2 that plays end to end in the sandbox, about 20 scenes in all.
- No name or story text in git (`scripts/check-private-content.test.mjs` passes); `pnpm test` passes.

## Deliver

Code changes, if any, to `main` (`feat(stories): …`); content stays private. Delete this packet, add a Done row in
[the handoff](../README.md), log the D-decision (fetch `main` first), write the next packet ahead (the game packet if
the owner has picked the steps, otherwise wave 1's chapter 3s), and ask the owner in one line to play the chapter 2s.
