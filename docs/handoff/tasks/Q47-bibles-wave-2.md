# Q47 — Bibles: wave 1's last, and wave 2

**uma-quest · Claude · L (private content) · Needs: the owner's read of the twenty outlines in the Story Sandbox (ST2b) ·
Before: their scenes (ST4) · Unblocks: wave 1's chapter 1 scenes, and two of D36's dual stories**

> Written 2026-11-09 (D39) from [the Story Sandbox design](../../design/story-sandbox.md), step ST3.

## Why

ST3 writes the bibles in waves of five travelers, one per Way (CM32), wave 1's first. Wave 1 (D5's batch 1: 1068, 1067,
1129, 1115 and 1134) has four stories at bible depth since D37, and 1134 is the last. Wave 2 follows the owner's SS ranks,
one per Way, skipping the stories already at bible depth (1108, the prototype, is one): **1118** (Healer, rank 1),
**1114** (Summoner, 3), **1133** (Spellblade, 4), **1081** (Warrior, 8) and **1116** (Mage, 9). Two of them start one of
D36's dual stories: 1118 pairs with 1108 (already at bible depth), and 1114 with 1144 (which stays an outline).

## Context (read first)

- [story-sandbox.md](../../design/story-sandbox.md), calls SB1–SB16, and the sandbox itself (`pnpm stories`).
- The owner's notes: `content/stories/reviews.json` (private). **Every note is a must-do or a must-answer.**
- The five bibles of D37 (1068, 1129, 1108, 1115, 1067): the depth to match. `heroBible` (epithet, look, background,
  motivation, goals, objectives, virtue, flaw, voice, career echoes), each boss's background, want, wound, voice, fight
  and fate, and `extras` for named townsfolk.
- The six outlines (D39). Their chapters stand unless a note or the bible changes them.
- [campaign.md](../../design/campaign.md)'s CM13 (no traveler dies or is maimed), CM14 (an optional public-domain tale),
  CM15 (career beats) and CM32–CM33 (the waves).

## Do

1. Apply the owner's notes on the outlines first: to the format and the sandbox (a code change), and to any story named.
2. Write the six bibles, in this order: 1134, 1118, 1114, 1133, 1081, 1116. Each at D37's depth, with a `tale` where one
   fits (CM14). Raise each to `bible`.
3. Where a bible changes a chapter, change the outline, and keep the other stories in step: a crossing played in two
   stories, a race run in one town, a link across stories. The World page's town table shows who shares a town.
4. No scenes yet: the owner reads each bible before its scenes (SB9, ST4).
5. The sandbox shows no checks on any story and none across them.

## Done when

- The Stories page shows eleven stories at bible depth, the other nine at outline, and no checks.
- No name or story text in git (`scripts/check-private-content.test.mjs` passes); `pnpm test` passes.

## Deliver

Code changes, if any, to `main` (`feat(stories): …`); content stays private. Delete this packet, add a Done row in
[the handoff](../README.md), log the D-decision (fetch `main` first), and ask the owner in one line to read the six bibles.
