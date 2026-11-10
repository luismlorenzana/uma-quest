# Q48 — Bibles: wave 3

**uma-quest · Claude · L (private content) · Needs: nothing (the owner's notes on the eleven bibles, if any, applied
first) · Before: the last four bibles, then the scenes (ST4) · Unblocks: the third hero of D36's party of three (1117)**

> Written 2026-11-09 (D40) from [the Story Sandbox design](../../design/story-sandbox.md), step ST3.

## Why

ST3 writes the bibles in waves of five travelers, one per Way (CM32). Wave 1 is complete and wave 2 is written (D37,
D40). Wave 3 follows the owner's SS ranks, one per Way, skipping stories already at bible depth: **1141** (Spellblade,
rank 7), **1106** (Healer, 10), **1137** (Warrior, 11), **1086** (Mage, 13) and **1117** (Summoner, 20, the last
Summoner). The four left after it (1149, 1144, 1076, 1090) are the next packet. 1117 completes the first side of D36's
three-hero party (with 1115 and 1116, both at bible depth); 1137 and 1141 each play a crossing that another bible
already tells (1129's chapter 3, 1116's crossing).

## Context (read first)

- [story-sandbox.md](../../design/story-sandbox.md), calls SB1–SB16, and the sandbox itself (`pnpm stories`).
- The owner's notes: `content/stories/reviews.json` (private). **Every note is a must-do or a must-answer.**
- D40's six bibles (1134, 1118, 1114, 1133, 1081, 1116): the depth and shape to match. `tale`; `heroBible` (epithet,
  look from her outfit's title, background, motivation, goals, objectives, virtue, flaw, voice, career echoes); each
  boss's background, want, wound, voice, fight and fate; `extras` for named townsfolk.
- The five outlines (D39). Their chapters stand unless a note or the bible changes them.
- [campaign.md](../../design/campaign.md)'s CM13 (no traveler dies or is maimed), CM14 (a public-domain tale) and CM15
  (career beats, checked against public records).

## Do

1. Apply the owner's notes first: to the format and the sandbox (a code change), and to any story named.
2. Write the five bibles in this order: 1117, 1141, 1137, 1106, 1086. Raise each to `bible`.
3. Where a bible changes a chapter, change the outline, and keep the other stories in step (a crossing told in two
   stories, a race run in one town, a link across stories; the World page's town table shows who shares a town).
4. No scenes yet (SB9, ST4).
5. The sandbox shows no checks on any story and none across them.

## Done when

- The Stories page shows sixteen stories at bible depth, the other four at outline, and no checks.
- No name or story text in git (`scripts/check-private-content.test.mjs` passes); `pnpm test` passes.

## Deliver

Code changes, if any, to `main` (`feat(stories): …`); content stays private. Delete this packet, add a Done row in
[the handoff](../README.md), log the D-decision (fetch `main` first), write the last four's packet ahead, and ask the
owner in one line to read the new bibles.
