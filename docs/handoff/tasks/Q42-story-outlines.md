# Q42 — The other fifteen story outlines

**uma-quest · Claude · M (private content, tool tweaks) · Needs: the owner's read of the five stories in the Story Sandbox
(ST1) · Before: the bibles in waves (ST3) · Unblocks: Q40's career numbers, Q35's chapter 1 bosses**

> Written 2026-11-09 (D36) from [the Story Sandbox design](../../design/story-sandbox.md), step ST2.

## Why

D36 built the sandbox, imported the owner's SS boards as a pack, wrote all twenty bundles as skeletons (every SS boss
placed once) and one prototype at bible depth. The next layer is the outline: five chapters a story, each with its town,
boss, career beat and beats. It is the layer where the world gets shared: towns, links and crossings start to repeat
across stories, so the fifteen are outlined together, against the five already written (D37).

## Context (read first)

- [story-sandbox.md](../../design/story-sandbox.md), calls SB1–SB15, and the sandbox itself (`pnpm stories`).
- The owner's notes: `content/stories/reviews.json` (private). **Every note is a must-do or a must-answer.**
- The prototype, `content/stories/bundles/1108.json`: the outline depth to match (`chapters`: n, title, city, boss,
  careerBeat, summary, three to six beats).
- [campaign.md](../../design/campaign.md)'s CM7, CM10, CM13, CM15 and CM23, and the spec's part 1 (SP1–SP4: the towns and
  biomes the `setting.json` towns follow).

## Do

1. Apply the owner's notes: to the format and the sandbox (a code change), to the five stories at bible depth (D37), and to any skeleton named.
2. For each of the fifteen skeleton bundles, write `chapters` 1–5: chapter 1 in her Way's zone-1 town (CM23), chapter N in a
   band-N town, chapter 5 at the rim; the career beat from her real record (debut, first crown, rival, setback, legacy;
   CM15), checked against public racing records; three to six beats each; no traveler dies or is maimed (CM13).
3. Check every `crossings` entry against the race it names and set `checked: true`, or fix it.
4. Spread the towns: no town hosts more than four stories' chapters, and every town hosts at least one.
5. Raise each bundle's `status` to `outline`. The sandbox shows no issues on any story and none across them.

## Done when

- The Stories page shows all 20 stories at outline depth or deeper, and no checks; every road draws on the World map.
- No name or story text in git (`scripts/check-private-content.test.mjs` passes); `pnpm test` passes.

## Deliver

Code changes to `main` (`feat(stories): …`); content stays private. Delete this packet, add a Done row in
[the handoff](../README.md), log the D-decision (fetch `main` first), and ask the owner in one line to read the outlines.
