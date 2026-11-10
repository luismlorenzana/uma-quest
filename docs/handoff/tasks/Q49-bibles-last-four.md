# Q49 — Bibles: the last four

**uma-quest · Claude · M (private content) · Needs: nothing (the owner's notes on the sixteen bibles, if any, applied
first) · Before: the scenes (ST4) · Unblocks: every story at bible depth, and D36's 1114–1144 dual with both sides
written**

> Written 2026-11-10 (D42) from [the Story Sandbox design](../../design/story-sandbox.md), step ST3.

## Why

ST3 writes the bibles in waves, one hero per Way (CM32). Waves 1–3 are written (D37, D40, D42). Four stories are left,
by the owner's SS ranks: **1149** (Mage, rank 15), **1144** (Spellblade, 16), **1076** (Healer, 17) and **1090**
(Warrior, 19). No Summoner is left, so the fourth wave has four. 1144 completes D36's dual with 1114 (whose bible is
written), and 1090 plays a crossing that 1116's bible already tells (the 2012 Maiden Crowns at one town).

## Context (read first)

- [story-sandbox.md](../../design/story-sandbox.md), calls SB1–SB16, and the sandbox itself (`pnpm stories`).
- The owner's notes: `content/stories/reviews.json` (private). **Every note is a must-do or a must-answer.**
- D42's five bibles and D40's six: the shape to match. `tale`; `heroBible` (epithet, look from her outfit's title,
  background, motivation, goals, objectives, virtue, flaw, voice, career echoes); each boss's background, want, wound,
  voice, fight and fate; `extras` for named townsfolk; a cross-story link where a boss is another story's woman in
  another guise (SB8).
- The four outlines (D39). Their chapters stand unless a note or the bible changes them; 1144's chapters 3 and 4 share
  their towns and events with 1114's, so the two stories must stay in step.
- [campaign.md](../../design/campaign.md)'s CM13 (no traveler dies or is maimed), CM14 (a public-domain tale) and CM15
  (career beats, checked against public records).

## Do

1. Apply the owner's notes first: to the format and the sandbox (a code change), and to any story named.
2. Write the four bibles in this order: 1144, 1090, 1149, 1076. Raise each to `bible`.
3. Where a bible changes a chapter, change the outline, and keep the other stories in step.
4. No scenes yet (SB9, ST4).
5. The sandbox shows no checks on any story and none across them.

## Done when

- The Stories page shows all twenty stories at bible depth and no checks.
- No name or story text in git (`scripts/check-private-content.test.mjs` passes); `pnpm test` passes.

## Deliver

Code changes, if any, to `main` (`feat(stories): …`); content stays private. Delete this packet, add a Done row in
[the handoff](../README.md), log the D-decision (fetch `main` first), and write ST4's first packet ahead: wave 1's
chapter 1 scenes (1068, 1067, 1129, 1115, 1134), written in the sandbox and gated on the owner's read of those five
bibles. Ask the owner in one line to read them.
