# Q13 — The slice, measured

**uma-quest · Claude · S · Needs: Q11 ✓, Q12 ✓; best after Q7, Q15, Q16 and Q18 (the slice in its own art) · Unblocks:
Q17's numbers**

## Why

The slice exists to settle the design's numbers with real play (SL15, plan Phase 3): how long a floor and a chapter take,
how many fights they hold, whether the iPhone keeps its frame rate and battery, and how fast things load. The app already
records each floor and each town visit as it's played (D21, D22, D23); this packet has the owner play the slice, reads
those records, writes them up, and turns what they show into fixes and into Q17's numbers.

## Context (read first)

- [first-slice.md](../../design/first-slice.md): Q13, R17, N2, SL12, SL15; the M4 exit.
- [plan.md](../../design/plan.md): Phase 3's Q13 line, CM10 (a chapter in 20–40 minutes).
- The records as built: [stage.md](../../game/stage.md) (a measured play), [dungeons.md](../../game/dungeons.md#playing-a-run-q11)
  (kind `run`, one a floor, with `fights`), [town.md](../../game/town.md) (kind `town`, one a visit, with `marks` naming the
  chapter's scenes played); `packages/domain/src/measure/measurement.ts`.
- D21: the owner won't run ten-minute measured plays; battery comes from a plain play, if they choose.

## Decisions made

- **Requirements covered:** **R17** (the app records minutes and fights per floor, minutes per chapter, fps, load times
  and chunk sizes, and syncs them) and **N2** (60 fps targeted, 30 the floor, battery per ten minutes recorded).
- **The owner's play:** once or twice in the installed app, Home → **Play**, the stand-in chapter from the townsperson by
  the well to its closing scene. No timer, no test script. Their one step, asked in one line with the link.
- **Battery without a test (D21):** Home's menu gains **Battery**: type the percentage now; it's kept as a measurement of
  kind `battery` with the time. Two entries around a play give battery per ten minutes of the records between them. It's
  optional: with no entries the write-up says battery wasn't measured.
- **Load times on every record:** a floor's and a town visit's first record carries `loads` (the stage's chunk, the first
  frame, the sprites), as the measured play does; later floors of the same visit carry none.
- **Reading the records:** `scripts/measurements-report.mjs` reads the `measurements` collection of the `quest`
  database through Firestore's REST API with the scoped gcloud (`CLOUDSDK_ACTIVE_CONFIG_NAME=default
  CLOUDSDK_CORE_PROJECT=uma-rpg`, read only) and prints the numbers as JSON: no names, no art, nothing private.
- **Minutes per chapter:** from the town visit whose `marks` hold the opening to the one holding the closing, the active
  minutes of every town visit and floor record between them.
- **The write-up:** `docs/design/slice-measured.md` and its page: minutes and fights per floor, minutes per chapter
  against CM10's 20–40, fps (mean, 1 % low, slowest frame) per scene and with battery saver on and off, battery per ten
  minutes, load times, chunk sizes, the build each came from.
- **Fixes as packets:** each number that misses its mark (a floor too long, too many fights, fps under 30, a slow load)
  becomes a packet from Q19 on, written before Q13 closes.

## Do

1. Home's **Battery** entry; the measurement kind `battery`; load times on run and town records; tests.
2. `scripts/measurements-report.mjs`, with a test on recorded fixtures.
3. Ask the owner for the play (one line, the link). Read the records; write `slice-measured.md` and its page.
4. The fix packets; the numbers handed to Q17 (its "numbers" section). Push, watch.

## Done when

- The owner's play is recorded and written up, with every number R17 and N2 name, or a note where one wasn't taken.
- The numbers are in Q17, and each fix they call for is a packet.

## Deliver

Commit to `main` (`docs(measure): …` and `feat(measure): …`), delete this packet, add a Done row in
[the handoff](../README.md) with the workflow link, and log the packet's D-decision (fetch `main` first).
