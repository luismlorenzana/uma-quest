# uma-quest: the first slice

> **Status: 2026-11-08 (D8).** The requirements and the planned tasks for uma-quest's first slice, from the hello app to a
> slice you play and we measure. Phase 1's cloud is live (Q1, Q2). **This doc is the brief a uma-quest session turns into
> packets**, one per task, keeping the ids here. Visual page: [previews/first-slice.html](previews/first-slice.html).
>
> It refines [plan.md](plan.md) (Phases 1–4, NG and DN calls) and [campaign.md](campaign.md) (CM calls), and adds the
> slice's calls SL1–SL17. Where they differ, this doc is current for the slice.

## The short answer

- **The slice is one complete loop of the game,** played on your iPhone at `uma-quest.web.app`:
  1. a town;
  2. a stand-in chapter's opening scenes;
  3. the world map;
  4. a five-floor forest dungeon with random 3D fights;
  5. the chapter's boss in the boss room;
  6. the closing scenes back in town.
- **The party is wave 1, batch 1's five travelers.** Their sprites are drawn and approved; uma-platform publishes them
  (UA5).
- **Four milestones:**

  | Milestone | What you get | Tasks |
  |---|---|---|
  | **M1, stood up** | The hello app on your Home Screen: signed in, its save synced | Q14 |
  | **M2, the engine** | A test room on your phone, with its frame rate and battery measured | Q3–Q7 |
  | **M3, the slice** | Fights, the dungeon, the town and the chapter | Q8–Q12, plus the art packets Q15 and Q16 |
  | **M4, measured** | The slice's numbers, which set the design spec's numbers | Q13 and Q17 |

- **The work:**
  - uma-quest has 15 tasks: 12 are Claude's and 3 are art packets for ChatGPT.
  - uma-platform owes four things: batch 1's sprites (UA5), the weapons and bubbles (UA8), three townsfolk (UA10) and,
    for after the slice, a landscape kit layout (KL1).
- **Ready now:** Q14 (the hello app), Q3 (moving the HD-2D research) and Q8 (copying the fight engine).
- **Your steps:**
  - a phone check at M1;
  - two short measured plays at M2;
  - three art reviews when ChatGPT asks;
  - the townsfolk review;
  - playing the slice at M4;
  - reading the design spec.

## What you'll play

1. **Install and sign in.** The app sits on your Home Screen and opens in landscape. It turns itself if the phone is
   upright. It signs in with your Google account and syncs its save.
2. **The town.** The Warrior region's inner town, built from its town kit, with an inn and a shop. Three townsfolk walk
   its streets.
3. **The chapter starts.** Your lead, the Warrior, has a chapter waiting. Talking to its marker plays the opening scenes:
   speakers walk, emote and talk, with portraits by the text box.
4. **The world map.** Tap the dungeon next to the town to travel.
5. **The dungeon:**
   - five floors of the forest, generated from a seed, the five Umas walking in single file;
   - random battles that cut to a 3D fight;
   - HP carried between fights;
   - a Spring at the entrance and on floor 3;
   - waystones, chests and a visible mini-boss;
   - Auto-explore.
6. **The boss room** holds the chapter's boss, a monster with its own fight script.
7. **Back in town,** the closing scenes play and the chapter's flags are set.

Measured as you play: minutes and fights per floor, minutes per chapter, frame rate, load times and battery per ten
minutes. The app records them and syncs them. The one exception is the battery: iOS doesn't let a web app read it, so
the app asks you for the percentage at the start and end of a measured play.

## Where things stand

| Done | |
|---|---|
| The plan, the campaign and the cloud plan | [plan.md](plan.md), [campaign.md](campaign.md), [the cloud plan](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/cloud/plan.md) |
| Q1, the workspace | D6 |
| Q2, the cloud and the pipeline | D7: `quest-api`, the `quest` database, site `uma-quest`, the deployer and sign-in; isolation checked |
| uma-rpg's H169 | Its D311: the shared project hardened |
| Batch 1's sprites | Drawn at 118 frames each and approved by you on 2026-11-08 ([format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md)) |
| uma-data 1.4.0, the sprite tools | uma-platform UA4 and UA2 |
| The sign-in entries | You added them on 2026-11-08 |

## Requirements

Each requirement has an id, where it comes from, and the task that checks it. A packet copies the requirements it covers into its Decisions and its Done-when.

### What it does

| Id | Requirement | From | Checked by |
|---|---|---|---|
| R1 | Installs on the Home Screen as a web app; signs in with Google for the one allowed email; shows the update prompt; keeps save v1 local first in Dexie and synced through `quest-api` | NG8, IN3 | Q14 |
| R2 | Draws with three.js, loaded on demand, on the turned stage: always landscape, turning itself when the phone is upright, with touches mapped through the turn and the safe areas kept | NG5, NG6, HD3 | Q4 |
| R3 | An orthographic camera tilted down that follows the leader; sprites at whole device pixels (one texel per device pixel at DPR 3) | HD4, CR3 | Q4, Q6 |
| R4 | A floating stick on the left half, Interact and Dash on the right; the keyboard on a desktop | DN26 | Q4 |
| R5 | Battery saver on by default on a phone: 30 fps, no blur or glow; a setting turns it off | DN27 | Q4 |
| R6 | Builds the 3D world from a biome kit's 2D tiles (floors, walls, edges, stairs) plus flat sprite props, with light painted into the kit, a few live lights near the party, fog, and optional tilt-shift and bloom. The same builder makes towns from a town kit | DN28, HD4 | Q5 |
| R7 | A written kit spec that ChatGPT can draw a biome kit and a town kit from | Plan Q5 | Q5, Q7, Q15 |
| R8 | Loads each Uma's sprite set from master data's `outfit-sprites` family by outfit id, plays its atlas with the face layer and blinks, and walks the five in single file in the leader's steps, tinted by the scene's light, with a soft shadow | D5, CR28, DN24, HD10 | Q6 |
| R9 | uma-rpg's fight engine, copied at a recorded commit with its tests. Fights start with carried HP and downed Umas; heals and revives can be cast outside fights for their MP | DN12, DN13 | Q8 |
| R10 | A 3D fight screen: the biome's battle set, five Umas against the foes, every fight event drawn with the format's actions, events and timings (impact, release, hold, repeat), held items in hand | Plan Q9, CR8, CR14 | Q9 |
| R11 | A dungeon generator: one biome's 15–25 room designs, five floors, every room reachable, and the same seed always making the same layout | DN6 | Q10 |
| R12 | Dungeon play: random battles with a visible danger meter and an Encounters setting (normal or half); only mini-bosses and bosses stand visible; Springs at the entrance and floor 3 (2 h recharge a party); waystones, and a wipe returning to the last one; chests a party; Auto-explore stopping at mini-bosses, bosses, low HP or a fully explored floor; a run saved without its position | DN7–DN9, DN15–DN18, DN22, DN26 | Q11 |
| R13 | A town built from its kit, with an inn (rest, party changes), a shop (DN14's three consumables), and townsfolk walking | CM21, CM22, DN14 | Q12 |
| R14 | A scene runner for scripts as data: speaker id, line, emote, camera beat, walk-to and flag changes, with the speaker's portrait from master data beside the text box | CM17 | Q12 |
| R15 | A world map screen: the town and its dungeon, a tap to travel to a reached place | CM24 | Q12 |
| R16 | One stand-in chapter: opening scenes in town, travel, the dungeon, the chapter's boss in the boss room, closing scenes and flags | CM10, CM26 | Q12 |
| R17 | The app records its own measurements (fps, load times, chunk sizes, minutes and fights per floor, minutes per chapter) and syncs them. iOS doesn't let a web app read the battery, so the app asks for the percentage at the start and end of a measured play | HD5, plan Q13 | Q4, Q6, Q13 |

### How it must behave

| Id | Requirement | From | Checked by |
|---|---|---|---|
| N1 | Main JS ≤ 180 KB gzip; three.js and every scene load on demand and are listed in `LAZY_MODULES` | NG17 | Q4, every packet |
| N2 | 60 fps targeted, 30 fps the floor, on the owner’s iPhone in the installed app; battery per ten minutes recorded | HD5 | Q4, Q6, Q13 |
| N3 | Landscape throughout on the turned stage; 44 pt targets; safe areas; `h-dvh`; reduced motion respected for camera beats and effects | NG6, SA23 | Q4, Q12 |
| N4 | No original-game content in git: no master data, names, Uma art or stories; the private-content guard runs in CI; screenshots with Uma art stay local | CLAUDE.md | every packet |
| N5 | Uma sprites come only from master data's private release, loaded while that Uma is on screen and cached | CR19, CR28 | Q6 |
| N6 | Code from uma-rpg is copied at a recorded commit with its tests, never imported | CLAUDE.md | Q8, Q14 |
| N7 | Every save change is a new version with its migration and tests; the production-save rules hold from Q14 (never move `account.updatedAt`; no server writes into a save) | NG8, uma-rpg incident | Q14, Q11, Q12 |
| N8 | Only uma-quest's cloud pieces; every push to `main` checks and deploys; no new cloud resources in the slice | NG9, NG15, NG18 | every packet |
| N9 | Vitest beside the code; no network in tests; the generator and the fight engine are deterministic and tested | AGENTS.md | Q8, Q10 |
| N10 | The manual (`docs/game/`) starts with Q14 and stays in step with every rule | AGENTS.md | every packet |
| N11 | Player-facing text is short: labels, counts and buttons; explanations behind a help button | AGENTS.md | Q12 |

## Milestones

Each milestone ends with exit checks you can see on the phone. Tasks inside a milestone run in parallel where their needs allow.

### M1 · Stood up

uma-quest becomes a real app on your iPhone: installed, signed in, its save syncing, and the parcel ping to uma-farm answered.

| Id | Task | Who | Size | Needs | State |
|---|---|---|---|---|---|
| [Q14](#q14) | **The hello app**: uma-rpg's stack copied: Google sign-in, save v1 synced, the update prompt and the Home Screen install. | Claude | M | Q2 ✓, the sign-in entries ✓ | Done (D11) |
| F3 | **uma-farm's hello app** *(uma-farm)*: Not needed by the slice: the ping already answers. Listed because the same week's sessions run it. | Claude | M | F2 ✓ | Ready |

**Exit:**

- You install it from `uma-quest.web.app`, sign in, and see the save sync
- `/api/farm-check` returns `{ ok: true }` from `farm-api` on the first signed-in call (SL14)
- uma-rpg's site, API and push tick are unchanged

### M2 · The engine

A test room drawn by the new engine: the turned stage, the camera, the stick, a kit-built room and batch 1's five Umas walking in single file.

| Id | Task | Who | Size | Needs | State |
|---|---|---|---|---|---|
| [Q3](#q3) | **The HD-2D research moves here**: uma-rpg's hd2d.md (HD1–HD10) and its page move to `docs/design/`, revised for the 256 full-colour sprites; uma-rpg keeps a pointer. | Claude | S | H168 closed ✓ | Done (D12) |
| [Q4](#q4) | **The stage**: three.js on demand, the turned stage, the camera, the stick and buttons, battery saver, the React overlay, and the measurement recorder. | Claude | L | Q14 | Done (D14) |
| [Q5](#q5) | **The world builder and the kit spec**: Code builds the 3D world from a kit's 2D tiles and flat props, with painted light, a few live lights, fog, tilt-shift and bloom; the kit spec for ChatGPT. | Claude | L | Q4 | Done (D15) |
| [Q6](#q6) | **Sprites in the engine**: Batch 1's sets from master data's `outfit-sprites`, the atlas played with the face layer and blinks, five in single file, tinted, with soft shadows. | Claude | M | Q4, UA5 (stand-in until then) | Done (D16) |
| [Q7](#q7) | **Art: the forest kit**: The forest biome kit to Q5's spec, with its battle set, authored in full colour and released in uma-art. | ChatGPT | M | Q5 (the kit spec) | Waiting |
| KL1 | **The landscape kit layout** *(uma-platform)*: A uma-kit minor for landscape screens, requested from Q4; needed by Phase 5, not the slice (SL10). | Claude | M | Q4 (the request) | To write |
| UA5 | **Batch 1's sprites published** *(uma-platform)*: The sprite-only publish into master data. Q6 loads from it. | Claude | M | UA2 ✓, UA4 ✓, your approval ✓ | Ready |

**Exit:**

- The test room runs in the installed app at a steady frame rate (60 targeted, 30 the floor)
- Load time and chunk sizes are recorded by the app, and battery per ten minutes from the two percentages you type, all written in the Done rows
- Batch 1's five Umas walk from master data's sprites, blinking, in single file
- The kit spec exists, and ChatGPT's forest kit (Q7) is drawn to it

### M3 · The slice

Everything the slice plays: the fight engine and its 3D screen, the dungeon generator and screen, the town, the story runner, the world map and the stand-in chapter.

| Id | Task | Who | Size | Needs | State |
|---|---|---|---|---|---|
| [Q8](#q8) | **The fight engine**: uma-rpg's `packages/domain/src/rpg/battle` copied at a recorded commit with its tests, the class and skill-tree rules it needs, then carried HP, downed Umas and out-of-fight heals. | Claude | L | Q1 ✓ | Done (D13) |
| [Q9](#q9) | **The fight screen**: The 3D fight: the biome's battle set, five Umas against the foes, every fight event drawn with the format's actions and timings. | Claude | L | Q6, Q8, Q7, Q16 (stand-in foes until then), UA8 (placeholder props until then) | Done (D20) |
| [Q10](#q10) | **The dungeon generator**: One biome's room designs, five floors, reachability checked, the same seed always the same layout. | Claude | M | Q5 (room-design format) | Done (D18) |
| [Q11](#q11) | **The dungeon screen**: Walking a generated dungeon: random battles and the danger meter, visible mini-boss and boss, Springs and waystones, chests, Auto-explore, a run saved without its position. | Claude | L | Q9, Q10 | Done (D22) |
| [Q12](#q12) | **The town, the story runner and the world map**: One kit-built town with an inn, a shop and three townsfolk; the scene runner; the world map; one stand-in chapter whose boss takes the dungeon's boss room. | Claude | L | Q6, Q5, Q15, UA10, UA8 | Done (D23) |
| [Q15](#q15) | **Art: the Warrior region's town kit**: The town kit for the Warrior region's style, to Q5's spec, authored in full colour and released in uma-art. | ChatGPT | M | Q5 (the kit spec) | Waiting |
| [Q16](#q16) | **Art: the slice's foes**: The forest's common foes, its mini-boss and the stand-in chapter's monster boss, with the foe family's contract, released in uma-art. | ChatGPT | M | Q8 (the fight events), Q5 (the style) | Waiting |
| UA8 | **Weapons and bubbles** *(uma-platform)*: Ten held weapons and eight emote bubbles in uma-art. Q9 and Q12 use them. | ChatGPT | M | — | Ready |
| UA10 | **Three townsfolk** *(uma-platform)*: The townsfolk profile on 103301, 112001 and 109801 (batch T1). Q12 casts them. | ChatGPT | S | UA2 ✓ | Ready |

**Exit:**

- A full run of the stand-in chapter plays from the town's marker to the closing scenes
- Every fight event is drawn with the format's actions and timings, weapons in hand
- Five floors generate from a seed, every room reachable; a wipe returns to the last waystone
- Three townsfolk walk the town; scenes play with portraits, emotes and bubbles

### M4 · Measured

You play the slice; its numbers settle the design spec (Phase 4), which writes the queue for band 1 (Phase 5).

| Id | Task | Who | Size | Needs | State |
|---|---|---|---|---|---|
| [Q13](#q13) | **The slice, measured**: You play the slice; the app's recorded numbers are written up and set the design's numbers. | Claude | S | Q11, Q12 | Waiting |
| [Q17](#q17) | **The design spec (Phase 4)**: Plan Phase 4: the campaign settled, growth, dungeons, economy and crafting, save v1's shape onward, the screens, wave 1's five bibles, and the Phase 5 queue. | Claude | L | Q13 (to finish) | **Drafted** (D26): [spec/](spec/README.md) |

**Exit:**

- Minutes and fights per floor, minutes per chapter, frame rate, battery and load times are recorded
- The design spec (Q17) is finished with those numbers, and wave 1's five story bibles are ready for your read
- Phase 5's packets are listed, with their needs

## The tasks in detail

What each task delivers, what it covers, and how we know it's done. The packet adds the context to read, the exact files and the Deliver steps, from [the handoff's template](../handoff/README.md#how-a-packet-reads).

### Q14

**The hello app** · Claude · M · Needs: Q2 ✓, the sign-in entries ✓ · Ready

**Done 2026-11-08 (D11):** the packet is closed in [the handoff](../handoff/README.md#done), and the app is described in the manual's [architecture.md](../game/architecture.md).

**Delivers:**

- The web app on uma-kit's shell, auth and content, with the PWA set up as uma-rpg's
- Save v1 `{ version: 1, account: { uid, createdAt, updatedAt } }`, local first, `GET`/`PUT /api/save` with uma-rpg's conflict rule and `saveRescues`
- `apps/web/.env.production` with the "Uma Quest web" app's public config
- The manual's first page

**Covers:** R1, N6, N7, N10

**Done when:**

- You install it, sign in and see the save sync on the phone
- The first signed-in `/api/farm-check` returns `{ ok: true }`
- uma-rpg is unchanged

**Notes for its packet:**

- It already says what to copy from uma-rpg; add the measurement record's shape (R17) only if it's cheap, or leave it to Q4

### Q3

**The HD-2D research moves here** · Claude · S · Needs: H168 closed ✓ · **Done (D12)**

Done 2026-11-08: [hd2d.md](hd2d.md) and [its page](previews/hd2d.html); uma-rpg's copy is a pointer.

**Delivers:**

- `docs/design/hd2d.md` and its page, with HD1–HD10 kept or revised against format.md (CR2, CR3, CR10)
- uma-rpg's copy marked as moved, with a link

**Covers:** SL7

**Done when:**

- Both repos link to the moved doc; nothing in uma-rpg points at a missing file

**Notes for its packet:**

- HD9 ("sets from generator scripts") is revised by SL7: kits are authored in full colour

### Q4

**The stage** · Claude · L · Needs: Q14 · **Done (D14)**

Done 2026-11-08: the manual's [stage.md](../game/stage.md); the owner's measured play is the open step.

**Delivers:**

- three.js pinned to the newest release when the packet starts, loaded on demand and listed in `LAZY_MODULES`
- The turned stage: landscape always, turning itself in portrait, touches mapped, safe areas kept
- An orthographic camera tilted down, following a stand-in leader; whole-device-pixel sprite placement
- The floating stick, Interact and Dash; the keyboard on desktop
- Battery saver on by default on phones (30 fps, no blur or glow)
- uma-kit's React screens drawn over the canvas
- The measurement recorder (R17): fps, load times and chunk sizes, plus a battery prompt at the start and end of a measured play, synced to `quest-api`
- A dev route `/test-room` with stand-in blocks and a stand-in Uma

**Covers:** R2, R3, R4, R5, R17, N1, N2, N3, SL12, SL13

**Done when:**

- The test room runs in the installed app; your measured play is recorded
- Main JS stays under 180 KB with three.js lazy
- uma-rpg's freeze is written in its CLAUDE.md, README and handoff (SL13)

**Notes for its packet:**

- Write uma-kit's landscape-layout request (KL1) here, from what the overlay needed, and hand it to uma-platform (SL10)
- The measurement store: a `measurements/{id}` collection in `quest`, written by `quest-api` from the owner's signed-in calls; never part of the save

### Q5

**The world builder and the kit spec** · Claude · L · Needs: Q4 · **Done (D15)**

Done 2026-11-08: [kits.md](kits.md) and the manual's [world.md](../game/world.md).

**Delivers:**

- The builder: floors, walls, edges, stairs and props from a kit atlas; towns from a town kit with the same code
- Lighting: light painted into the kit, up to a few live lights near the party, fog; tilt-shift and bloom off under battery saver
- **The kit spec** (`docs/design/kits.md`): the tile grid, the atlas and metadata, the room-design format the generator reads (Q10), the town format, and the style (full colour, lit from the top front-left, matching format.md §10)
- A stand-in kit drawn in code, so the builder runs before Q7

**Covers:** R6, R7, SL4, SL7

**Done when:**

- The test room is built from the stand-in kit by the builder
- The kit spec is complete enough for Q7 and Q15 to start

**Notes for its packet:**

- The room-design format is shared with Q10: define it here once

### Q6

**Sprites in the engine** · Claude · M · Needs: Q4, UA5 · **Done (D16)**

Done 2026-11-08: the manual's [sprites.md](../game/sprites.md); the owner's measured plays are the open step.

**Delivers:**

- The loader: `uma-data` 1.4.0's `spriteSet` by outfit id, loaded while on screen and cached (CR28)
- The atlas player: frames, timings and events from format.md §5–§7; the face layer and blinks in the battle facing
- Four facings in the field (CR4, CR10), single file in the leader's steps (DN24)
- Scene-light tint and a soft shadow (HD10)

**Covers:** R3, R8, N2, N5, SL3

**Done when:**

- Batch 1's five walk the test room from the published sets
- The second measured play is recorded

**Notes for its packet:**

- Until UA5 publishes, run the stand-in set made to the format's cell and anchors

### Q7

**Art: the forest kit** · ChatGPT · M · Needs: Q5 (the kit spec) · Waiting

**Delivers:**

- The forest kit in a new uma-art family: floors, walls, edges, stairs, props and the battle set's pieces
- Its masters and a deterministic export script (SL7)
- A uma-art minor release, published by ChatGPT

**Covers:** R6, SL4, SL6, SL7

**Done when:**

- The release is published, and the builder draws a room from it
- You approved its look

**Notes for its packet:**

- This repo's session writes the packet for ChatGPT; the art ships in uma-art (change protocol). The first uma-quest packet using it pins the release

### Q8

**The fight engine** · Claude · L · Needs: Q1 ✓ · **Done (D13)**

Done 2026-11-08: the manual's [fights.md](../game/fights.md) has the engine as built and the event list for Q9 and Q16.

**Delivers:**

- The engine and its tests in `@quest/domain`, with the commit recorded
- The class and skill rules the engine reads
- DN12: fights start from carried HP and MP, downed stays down
- DN13: heals and revives cast outside fights, for MP
- A list of the fight events the screen must draw, for Q9 and Q16

**Covers:** R9, N6, N9, SL9

**Done when:**

- The copied tests pass, and new tests cover DN12 and DN13
- Nothing imports from uma-rpg

**Notes for its packet:**

- Pure domain: it can run now, beside M1 and M2 (SL9)
- Copy before uma-rpg freezes at Q4, or record the frozen commit

### Q9

**The fight screen** · Claude · L · Needs: Q6, Q8, Q7, Q16 (stand-in foes until then), UA8 (placeholder props until then) · **Done (D20)**

Done 2026-11-08 on stand-ins: the manual's [fights.md](../game/fights.md#the-screen-q9).

**Delivers:**

- The fight scene on the turned stage, loaded on demand
- Event playback: impact, release, hold and repeat at the format's timings
- Held weapons in hand from uma-art (UA8), bubbles over heads
- The fight's commands and readouts over the canvas
- Reduced motion respected

**Covers:** R10, N1, N3

**Done when:**

- Every event in Q8's list is drawn by every action it can trigger
- A fight against the forest's foes plays to its end in the installed app

### Q10

**The dungeon generator** · Claude · M · Needs: Q5 (room-design format) · **Done (D18)**

Done 2026-11-08: the manual's [dungeons.md](../game/dungeons.md).

**Delivers:**

- 15–25 forest room designs in Q5's format
- The generator in `@quest/domain`: five floors from a seed, every room reachable, the Spring, waystones, chests and the mini-boss and boss rooms placed
- Determinism and reachability tests over many seeds

**Covers:** R11, N9

**Done when:**

- Thousands of seeds pass reachability; one seed always yields the same floors

### Q11

**The dungeon screen** · Claude · L · Needs: Q9, Q10 · Waiting

**Delivers:**

- The dungeon scene from Q5's builder and Q10's floors
- DN7 and DN8: random battles, the danger meter, the Encounters setting
- DN9: mini-boss and boss standing visible
- DN15 and DN16: Springs (2 h a party) and waystones, a wipe returning to the last one
- DN22 chests a party; DN26 Auto-explore and its stops
- DN18: save v2 holds the run (floor, waystone, each Uma's HP, MP and state, chests, rooms seen, fight count), never the position

**Covers:** R12, N7

**Done when:**

- A run of five floors plays in the installed app, with a wipe and a Spring tested
- Save v2 migrates v1 and round-trips a run

### Q12

**The town, the story runner and the world map** · Claude · L · Needs: Q6, Q5, Q15, UA10, UA8 · Waiting

**Delivers:**

- The town scene from the town kit (Q15): inn (rest, party changes), shop (DN14's three consumables), the three townsfolk from UA10 walking
- The scene runner (CM17): lines, portraits from master data, emotes and bubbles, camera beats, walk-to, flags
- The script format's schema and its tests in git (CM16)
- The world map screen (CM24) with the town and its dungeon
- The stand-in chapter (SL5), and its boss in the boss room (CM26)
- Save v3: story flags and the shop's stock

**Covers:** R13, R14, R15, R16, N3, N7, N11, SL5

**Done when:**

- The stand-in chapter plays from the marker to the closing scenes
- The scenes show portraits, emotes and bubbles, and set their flags

### Q15

**Art: the Warrior region's town kit** · ChatGPT · M · Needs: Q5 (the kit spec) · Waiting

**Delivers:**

- The town kit: streets, buildings (inn, shop, houses), props
- Masters and a deterministic export
- A uma-art minor release

**Covers:** R13, SL4, SL6, SL7

**Done when:**

- The release is published, and the builder draws the town from it
- You approved its look

### Q16

**Art: the slice's foes** · ChatGPT · M · Needs: Q8 (the fight events), Q5 (the style) · Waiting

**Delivers:**

- The foe family's contract (SL8): cell sizes, anchors (hit, cast), facing right, and the actions a foe plays (idle, attack, cast, hurt, down) with their events
- Three common foes, one mini-boss body and one boss body, in full colour
- Masters, a deterministic export and a uma-art minor release

**Covers:** R10, R12, R16, SL5, SL6, SL8

**Done when:**

- The release is published, and Q9 plays a fight against each
- You approved their look

**Notes for its packet:**

- The contract is written by this repo's session in the packet, from Q8's event list and format.md's conventions; the bestiary's full format is Phase 4's

### Q13

**The slice, measured** · Claude · S · Needs: Q11, Q12 · Waiting

**Delivers:**

- A measurement page: minutes and fights per floor, minutes per chapter, frame rate, battery per ten minutes, load times and chunk sizes
- The fixes the numbers call for, as packets

**Covers:** R17, N2

**Done when:**

- Your play is recorded and written up
- The numbers are handed to Q17

### Q17

**The design spec (Phase 4)** · Claude · L · Needs: Q13 (to finish) · Waiting

**Delivers:**

- The spec in `docs/design/` at uma-rpg's class-progression.md standard, with preview pages
- The world map's 25 zones and biomes; the EXP curve to 50; Job Points; classes; the DN calls settled; consumables and their accept list for uma-farm's parcels
- Wave 1's five story bibles, private, in `content/` (CM18)
- Phase 5's packet queue

**Covers:** SL15

**Done when:**

- You've read and answered it, and the five bibles
- uma-farm has uma-quest's accept list for `uma-post`

**Notes for its packet:**

- Start it beside M2; finish it with Q13's numbers (SL15)

## What other repos owe

| From | What | Needed by | State |
|---|---|---|---|
| uma-platform | **UA5:** batch 1's five sets in master data's `outfit-sprites` | Q6 (a stand-in until then) | Ready |
| uma-platform | **UA8:** ten held weapons and eight emote bubbles in uma-art | Q9, Q12 (placeholders until then) | Ready (ChatGPT) |
| uma-platform | **UA10:** three townsfolk (103301, 112001, 109801), published with or after UA5 | Q12 | Ready (ChatGPT) |
| uma-platform | **KL1:** uma-kit's landscape layout, a kit minor requested from Q4 | Phase 5, not the slice | To write |
| uma-platform (uma-art) | Releases for Q7, Q15 and Q16, published by ChatGPT | Q5's builder, Q9, Q12 | After Q5 and Q8 |
| uma-farm | `farm-api`'s ping, live | Q14's first signed-in call | Done (F2) |
| uma-farm | Parcels of DN14's consumables | Phase 5, after Q17's accept list | Later |
| uma-rpg | The freeze notes (NG13) | Q4 writes them | With Q4 |

uma-platform's side is in its [new-apps doc](https://github.com/luismlorenzana/uma-platform/blob/main/docs/new-apps/README.md), and uma-farm's in its
[first-playable doc](https://github.com/luismlorenzana/uma-farm/blob/main/docs/design/first-playable.md).

## The order

```
M1  Q14 ───────────────────────────────┐
     Q3 (docs, any time)                │
     Q8 (pure domain, any time) ──────┐ │
M2  Q4 ◄────────────────────────────── ┼─┘   UA5 (uma-platform) ──┐
     Q5 ◄── Q4                          │                          │
     Q6 ◄── Q4 + UA5 ◄─────────────────┼──────────────────────────┘
     Q7 (art) ◄── Q5's kit spec         │
M3  Q10 ◄── Q5's room format            │
     Q16 (art) ◄── Q8's events + Q5     │
     Q15 (art) ◄── Q5's kit spec        │
     Q9  ◄── Q6 + Q8 + Q7 (+ Q16, UA8) ◄┘
     Q11 ◄── Q9 + Q10
     Q12 ◄── Q5 + Q6 + Q15 + UA10 + UA8
M4  Q13 ◄── Q11 + Q12
     Q17 (started beside M2) ◄── Q13
```

**Critical path:** Q14 → Q4 → Q5 → (Q7, Q15) → Q9/Q12 → Q11 → Q13. Q8, Q3 and the platform's UA5, UA8 and UA10 run
beside it.

## Your steps

| When | Step | State |
|---|---|---|
| Now | The four sign-in entries | Done 2026-11-08 |
| After Q14 | The phone check: install, sign in, see the save sync | Waiting |
| After Q4 and Q6 | Ten minutes in the test room each time; type the battery percentage when the app asks | Waiting |
| When ChatGPT asks | The forest kit's look (Q7), the town kit's (Q15), the foes' (Q16) | Waiting |
| When ChatGPT asks | The three townsfolk's key and set reviews (UA10) | Waiting |
| After Q12 | Play the slice once or twice (Q13) | Waiting |
| After Q17 | Read the design spec and wave 1's five story bibles | Waiting |

## Risks

| Risk | What keeps it small |
|---|---|
| WebGL is too slow or drains the battery on the iPhone | M2 measures a test room before any content; battery saver is the default |
| The HD-2D look doesn't land with full-colour sprites | Q7's kit matches the sprites' style (SL7), and you see it at M2 before the slice is built |
| The turned stage misreads touches on iOS | Q4's first deliverable, tested on the phone before anything is built on it |
| The fight engine drifts from uma-rpg's | Expected: uma-quest owns it from the copy on (N6); the commit is recorded |
| A traveler's sprite set is heavy to load | UA5 picks the encoding (≤ 3 MB a traveler); sets load only while that Uma is on screen |
| Art arrives late | Every art need has a stand-in: a code-drawn kit, stand-in foes, placeholder props |
| Three art packets in a row for ChatGPT | Q7 and Q15 share Q5's spec; Q16 is small (five bodies) |

## For the session that writes the packets

- **Read first:** this doc, [plan.md](plan.md), [campaign.md](campaign.md), [decisions.md](../decisions.md), the
  [handoff](../handoff/README.md), and uma-platform's [format.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/format.md) and
  [pipeline.md](https://github.com/luismlorenzana/uma-platform/blob/main/docs/sprites/pipeline.md).
- **One packet per task** here, keeping its id: Q3–Q13, Q15, Q16 and Q17. Q14 exists already.
  - Each follows the handoff's "How a packet reads".
  - Copy in the requirements a packet covers (R, N), the calls it rests on (SL, NG, DN, CM, CR) and its Done-when
    checks.
- **Write a milestone's packets before it starts,** so the queue is always ready (the owner, 2026-11-08). Revise a
  written packet when an earlier one changes its inputs.
- **Art packets are ChatGPT's:** Q7, Q15 and Q16. This session writes them, and ChatGPT draws, merges and publishes the
  uma-art release. The first uma-quest packet that draws the art pins it.
- **Decisions** go in [decisions.md](../decisions.md) from D10 (fetch `main` first). Each packet logs its own.
- **Across repos:** hand KL1 to uma-platform as a "Both apps" request from Q4, and tell uma-farm when Q17's accept list
  is ready.

## Calls

The slice's calls. They join the plan's NG, DN and CM calls, and D8 logs them.

| Id | Call |
|---|---|
| SL1 | The first slice is four milestones: **M1** stood up (Q14), **M2** the engine (Q3–Q7), **M3** the slice (Q8–Q12, Q15, Q16) and **M4** measured (Q13, with the design spec Q17) |
| SL2 | Packets are written by uma-quest's own session from this doc, one per task, keeping its ids, and each milestone's before it starts |
| SL3 | The slice's party is wave 1, batch 1 (D5): 106801, 106701, 112901, 111501 and 113401, loaded from master data once UA5 publishes; a stand-in set until then |
| SL4 | One biome, **forest**, for the dungeon and its fights; one town in the **Warrior region's** style, its inner town, since the stand-in chapter's lead is the Warrior (CM23); the dungeon is the Warrior zone's easier one, Lv 1 (CM25) |
| SL5 | The stand-in chapter is generic text in git, its speakers named by outfit id and their names read from master data at run time (CM16). Its boss is a monster from Q16, so the slice needs no rival add-on (CR13) |
| SL6 | Art packets Q7 (forest kit), Q15 (town kit) and Q16 (foes) are written here for ChatGPT and ship in uma-art (the change protocol); the first packet using each pins it; stand-ins until then |
| SL7 | Kits and foes are authored in full colour to match the sprites (format.md §10), with masters and a deterministic export, as UA8 does for props. uma-platform logs the P35 amendment (its NA4). This revises HD9's "from generator scripts" |
| SL8 | Q16 writes the foe family's contract (cells, anchors, facing right, actions and events) from Q8's event list; the bestiary's full format is Phase 4's |
| SL9 | The fight engine (Q8) can start now: it's pure domain and waits on no screen |
| SL10 | The slice draws its few menus (fight commands, text box, pause, the party) itself over the canvas; uma-kit's landscape layout (KL1) is requested from Q4 and needed by Phase 5 (NG6) |
| SL11 | Every save change is a new version with its migration and tests: v2 holds the dungeon run (Q11), v3 the story flags and the shop (Q12). The production-save rules hold from Q14 |
| SL12 | Measurements happen on your iPhone in the installed app, recorded by the app (fps, load times, play timings) and synced to `quest-api`'s `measurements` collection, never the save. iOS doesn't let a web app read the battery, so the app asks you for the percentage at the start and end of a measured play |
| SL13 | uma-rpg freezes when Q4 starts (NG13, uma-rpg D308): Q4 writes the freeze into uma-rpg's CLAUDE.md, README and handoff, with bug fixes only from then |
| SL14 | The parcel ping's live check is Q14's first signed-in call to `/api/farm-check`; parcels themselves come after the slice (uma-farm Phase 5) |
| SL15 | The design spec is Q17, started beside M2 and finished with Q13's numbers; it writes the Phase 5 queue and uma-quest's accept list for `uma-post` |
| SL16 | No new cloud resources in the slice: the stories bucket stays empty until Phase 5, and the measurements live in the `quest` database |
| SL17 | The slice is built for the iPhone; the desktop keyboard is for development only |
