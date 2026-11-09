# Handoff: open work

> **Status: 2026-11-08, after D27.** **M1 is met** (Q14). M2's code is in (Q3–Q6); Q7's forest kit is delivered in
> uma-art **2.23.0** (uma-platform P110), ready for the game's consumer pin. The owner skips the measured plays, and
> runs record themselves instead (D21). **M3's code is done** (Q8–Q12): the
> stand-in chapter plays from town to the forest's boss and back, saved as save v3, on stand-in kits and foes until
> ChatGPT's Q7, Q15 and Q16. **M4's packets are written** (Q13, Q17) and Q18 is done (UA8's weapons in fights). **Q17's design spec
> is drafted** ([docs/design/spec/](../design/spec/README.md), SP1–SP79, D26) with wave 1's five private bibles; it waits on
> the owner's read and on Q13's numbers. **Phase 5's B1 packets are written** (Q19, Q20, Q21; D27). Q13 waits on the owner's play, best once ChatGPT's art lands. **The current
> initiative is [the first slice](../design/first-slice.md)** (SL1–SL17, [page](../design/previews/first-slice.html)): its
> requirements and every planned task, from the hello app (Q14) to a slice you play and we measure (Q13).
>
> - **The manual of the game as built** is [docs/game/](../game/README.md), from Q14's
>   [architecture.md](../game/architecture.md).
> - Each task is a self-contained packet in [tasks/](tasks/). Start a worker, Claude or ChatGPT, with uma-platform's
>   [master prompt](https://github.com/luismlorenzana/uma-platform/blob/main/docs/handoff/master-prompt.md) and name the
>   packet: "Take Q1".
> - Workers decide what a packet leaves open, record it, and flag their own packets done: delete the packet and add a
>   Done row below. Claude merges and deploys its own finished packets; ChatGPT merges its own.

## The first slice

Each task becomes a packet in [tasks/](tasks/), written by a uma-quest session from
[first-slice.md](../design/first-slice.md), which has every task's deliverables and checks. Packet ids continue from Q19
(Q3–Q17 are the doc's, Q18 the first after them); decision numbers continue from D27. **Phase 5's queue takes Q19–Q36**
([spec part 7](../design/spec/07-phase-5-queue.md), SP75); packets Q13 opens for missed targets take the next free numbers
after Q36.
**Every packet of the first slice is written** (D10, D17, D24): M4's Q13 and Q17 too.

| Milestone | Id | What | Who | Size | Needs | State |
|---|---|---|---|---|---|---|
| M1, stood up | Q14 | The hello app: uma-rpg's stack, Google sign-in, save v1 synced, the update prompt, the Home Screen | Claude | M | Q2 ✓, the sign-in entries ✓ | **Done** (D11), phone check passed |
| M2, the engine | Q3 | The HD-2D research moves here from uma-rpg: [hd2d.md](../design/hd2d.md) | Claude | S | H168 ✓ | **Done** (D12) |
| | Q4 | The stage: three.js, the turned stage, the camera, the stick, battery saver, the measurement recorder: [stage.md](../game/stage.md) | Claude | L | Q14 ✓ | **Done** (D14); measured plays skipped, runs record themselves (D21) |
| | Q5 | The world builder and the kit spec: [world.md](../game/world.md), [kits.md](../design/kits.md) | Claude | L | Q4 ✓ | **Done** (D15) |
| | Q6 | Sprites in the engine, from master data: [sprites.md](../game/sprites.md) | Claude | M | Q4 ✓, uma-platform UA5 ✓ (release 4757517816a0) | **Done** (D16); measured plays skipped (D21) |
| | Q7 | Art: the forest kit (ChatGPT, uma-art) | ChatGPT | M | Q5's kit spec ✓ | **Delivered** (uma-art 2.23.0, uma-platform P110); consumer pin next |
| M3, the slice | Q8 | The fight engine copied, then carried HP and out-of-fight heals: [fights.md](../game/fights.md) | Claude | L | Q1 ✓ | **Done** (D13) |
| | Q9 | The fight screen: [fights.md](../game/fights.md#the-screen-q9) | Claude | L | Q6 ✓, Q8 ✓, Q7 (Q16, UA8; stand-ins until then) | **Done** (D20) |
| | Q10 | The dungeon generator: [dungeons.md](../game/dungeons.md) | Claude | M | Q5 ✓ (the room-design format) | **Done** (D18) |
| | Q11 | The dungeon screen and save v2: [dungeons.md](../game/dungeons.md#playing-a-run-q11) | Claude | L | Q9 ✓, Q10 ✓ | **Done** (D22) |
| | Q12 | The town, the story runner, the world map, the stand-in chapter; save v3: [town.md](../game/town.md), [story.md](../game/story.md) | Claude | L | Q5 ✓, Q6 ✓, Q11 ✓, UA10 ✓, UA8 ✓ (bubbles), Q15 (the stand-in kit until then) | **Done** (D23) |
| | Q15 | [Art: the Warrior region's town kit](tasks/Q15-town-kit.md) (ChatGPT, uma-art) | ChatGPT | M | Q5's kit spec ✓ | **Ready** |
| | Q16 | [Art: the slice's foes and their contract](tasks/Q16-slice-foes.md) (ChatGPT, uma-art) | ChatGPT | M | Q8 ✓, Q5 ✓ | **Ready** |
| | Q18 | UA8's held weapons in fights: [fights.md](../game/fights.md#the-screen-q9) | Claude | S | Q9 ✓, UA8 ✓ | **Done** (D25) |
| M4, measured | Q13 | [The slice, measured](tasks/Q13-slice-measured.md) | Claude | S | Q11 ✓, Q12 ✓; best after Q7, Q15, Q16, Q18 | **Ready** (waits on the owner's play) |
| | Q17 | [The design spec (the plan's Phase 4)](tasks/Q17-design-spec.md): [docs/design/spec/](../design/spec/README.md) | Claude | L | Q13 (to finish) | **Drafted** (D26); waits on the owner's read and Q13's numbers |

**Order:** Q14 first; Q3 and Q8 can run beside it. Then Q4 → Q5 → Q6, the art from Q5's spec, and the slice. The full
order and the critical path are in [the doc](../design/first-slice.md#the-order).

## Phase 5: band 1

The queue is the spec's [part 7](../design/spec/07-phase-5-queue.md) (SP74–SP79): eighteen packets, Q19–Q36, in four
milestones, written ahead from it before each milestone. B1's three are written (D27).

| Milestone | Id | What | Who | Size | Needs | State |
|---|---|---|---|---|---|---|
| B1, growth and the save | Q19 | Growth's rules: EXP, JP, Class Ranks, her Way's classes, the traveler's build, the balance bar; the frozen table retired ([fights.md](../game/fights.md)) | Claude | L | Q17 ✓ (drafted) | **Done** (D28) |
| | Q20 | [Save v4](tasks/Q20-save-v4.md): travelers on their own outfits, parties, materials, shared dungeons; v3 migrated; fights pay EXP and JP | Claude | M | Q19 ✓ | **Ready** |
| | Q21 | [Menus onto `KitStage`](tasks/Q21-menus-on-kitstage.md): uma-kit 0.18 pinned, the slice's menus on its landscape layout | Claude | M | uma-kit 0.18 ✓ (P103) | **Ready** |
| B2, band 1's world | Q22–Q26 | The world map's 25 zones; the Hub and four towns; band 1's ten dungeons; its bestiary data; pay, drops, claims and Sweeps | Claude | M–L | B1 | To write before B2 |
| B3, the party's screens | Q27–Q29 | The party menu; the traveler sheet and classes; the shop and the smith | Claude | M | B1, Q26 | To write before B3 |
| B4, wave 1's chapter 1s | Q30, Q31, Q35, Q36 | Chapters as private content; the quest log; the five chapter 1s; band 1 measured | Claude | S–L | B2, your read of the bibles, your play | To write before B4 |
| Art | Q32–Q34 | Four town kits, four biome kits, band 1's bestiary | ChatGPT | L | Q15, Q7, Q16 approved | To write as B1 ends |

**Order:** Q19 and Q21 side by side, then Q20.

## Across the repos

- **uma-rpg:** H169 (its project hardened) is done (uma-rpg D311). **Frozen, still live, from 2026-11-08** (NG13, SL13): Q4 wrote it into its CLAUDE.md, README and handoff (its D313, `78235c6`); bug fixes only.
- **uma-farm:** F2 brings `farm-api`'s ping, with `quest-api-runtime` on its list. **uma-quest's accept list is final**
  (Q17, [spec part 5](../design/spec/05-accept-list.md), D26): tonic 10, party meal 5, revive 3 a day with uma-quest's
  effects, added to uma-farm's handoff (its `9ea1069`) for its F7. Parcels stay parked (uma-farm D22).
- **uma-platform:**
  - P88–P90 are logged;
  - the sprite pipeline (P91, [UA1–UA10](https://github.com/luismlorenzana/uma-platform/blob/main/docs/handoff/README.md#uma-sprites-the-pipeline-ua)): batch 1 is wave 1, UA7 draws its walking every way, `weary` and emotes, and UA5 publishes it before Q6;
  - UA5 (batch 1), UA8 (weapons and bubbles, uma-art 2.22.0) and UA10 (three townsfolk) are all delivered: Q12 uses the townsfolk and the bubbles; Q18 swaps in UA8's held weapons;
  - **left field walks** (the owner's feedback, D17): in the format as uma-platform P105; ChatGPT's UA12 drew batch 1's `walk-left` and `run-left`, **published in release `7c34dbe2c8de`** (P108) with UA10's three townsfolk; the game plays both from latest with no pin (D23);
  - KL1, the landscape kit layout: requested by Q4 ([kl1-request.md](../design/kl1-request.md)) and **released as uma-kit 0.18.0** (uma-platform P103): `KitStage` inside the turned stage, sheets from the right edge, AppFrame's rails. Phase 5's first menu packet pins it;
  - `uma-post` (PO1), the parcel format, is **parked**: the owner moved parcels to later (uma-farm D22). uma-quest's accept list is now **final** (D26, SP57–SP60), unchanged from D19's interim one: it ships as list version 1 when PO1 is built;
  - its side is in its [new-apps doc](https://github.com/luismlorenzana/uma-platform/blob/main/docs/new-apps/README.md).

## The owner's steps

| When | What |
|---|---|
| ~~Now~~ Done 2026-11-08 | **Kept private** (the owner's word; D-decision below). One word: make the repo public (NG1, IN14, free Actions minutes) or keep it private |
| ~~For Q1's CI~~ Done 2026-11-08 | On GitHub, for `uma-data`, `uma-kit`, `uma-work`, `uma-server` and `uma-art`: Package settings → **Manage Actions access** → add `uma-quest` with **Read** |
| ~~Q2~~ Done 2026-11-08 | The go for the cloud, and the two sign-in entries for `uma-quest.web.app` (added by the owner) |
| ~~Q14~~ Done 2026-11-08 | The phone check: installed, signed in, the save synced (`saves/{uid}` revision 1 at 18:10; the first signed-in `/api/farm-check` answered 200) |
| ~~Q4 and Q6~~ Skipped 2026-11-08 | ~~Two measured plays~~: the owner won't run them (D21); every floor of a run records its own minutes, fights and fps instead |
| When asked | The looks of the forest kit (Q7), the town kit (Q15) and the foes (Q16); the three townsfolk's reviews (uma-platform UA10) |
| **Q17, now** | **Read the design spec** ([its index page](../design/spec/previews/index.html), seven parts) **and wave 1's five story bibles** (private, on this Mac: `content/bibles/index.html`) |
| Q13 | Play the slice |

## Done

Packets finished go here, newest first.

| Id | Task | Commit |
|---|---|---|
| Q19 | Growth's rules (D28, [fights.md](../game/fights.md)): a `growth/` module, EXP on uma-rpg's 120 + 16L curve with SP18's fight EXP, Job Points at 1.5× buying Class Rank (20, 30, 40, 50 at Lv 12, 21, 30, 39), each Way's classes, and the traveler's build (uma-rpg's formulas, Extra Stats folded on its opening levels, one armor suit with its preset accessories' worth, weapon might, her class's Limit from Lv 5), which reproduces the old frozen table exactly at Lv 1–10, Class Rank aside. The slice's party stands on curve; foes follow SP32's levels by floor and bosses grow with the party's reach. The balance bar holds at Lv 5, 25 and 45. Checked in the preview: a forest fight won in 3 rounds and the boss in 8. Main JS 132.4 KB. [The deploy](https://github.com/luismlorenzana/uma-quest/actions/runs/42555489171) passed | `7b1cc5a` |
| Q7 | Original forest kit in **uma-art 2.23.0** ([platform P110](https://github.com/luismlorenzana/uma-platform/pull/82)): 37 full-colour frames on one 2048px atlas, committed masters and deterministic export, native/2× dark/light, room, scale and battle reviews; owner approved. `parseKitAtlas` passes with nothing missing, and this repo’s builder renders the review room. The game’s consumer pin replaces its stand-in forest kit. | uma-platform #82 |
| Q18 | UA8's held weapons (D25): fights draw uma-art 2.22.0's `held/` cells at their grips and scales in place of Q9's placeholders; the bow shows drawn while she shoots and a tome open while she casts; a kind the atlas lacks keeps the placeholder. Tests: every weapon the slice carries (Lv 1–10) has a cell with its grip inside it; the swaps; the fallback. Checked in the preview: all five hold their uma-art cells. [The deploy](https://github.com/luismlorenzana/uma-quest/actions/runs/42531187607) | `76b77cc` |
| Q12 | The town, the story runner, the world map and the stand-in chapter (D23). **Save v3:** gold, the bag of DN14's three items, who leads, and the story (flags, chapter progress, places reached); v2 migrates, and v1 through it; the server backs up a stored v2. **The Warrior town** from its design: the inn (rest an open run's party, who leads), the shop (Tonic, Party meal, Revive for gold), **UA10's three townsfolk** (101401 by the well, 100103 and 109701 strolling) from master data, the south gate. **Chapters as data:** a strict script format (line, emote, walk, face, camera, wait, flag; talk, arrive and boss triggers; needs and unless flags); **the scene runner** with the speaker's **portrait and name from master data**, emotes facing the camera with **uma-art 2.22.0's bubbles** (pinned, UA8), walks, camera pans, Skip and reduced motion. **The world map:** the town and the forest. **The stand-in chapter end to end:** the opening at the marker, the guardian's scene before the boss, the boss flag, the closing back in town, the chapter done. Chests pay into the save; items on the Party sheet; town visits recorded (kind `town`, with the scenes played). Tests: save v3 parse, migration and round trip; the script parser and the chapter's flow; the town design; items, the shop and the inn; the runner headless (order, bubbles, reduced motion, Skip, stand-ins). Checked in the preview: the save migrated to v3; the opening's five lines with portraits and names, bubbles and camera beats; the inn and the shop; the guardian's scene, the boss fight won, the forest cleared, the world map, the closing on arrival; the save at v3 with the chapter done. Production: main 132.4 KB; the town 4.3 KB, the map 1.4 KB. [The deploy](https://github.com/luismlorenzana/uma-quest/actions/runs/42528986092) | `550d4ad` |
| Q11 | The dungeon screen and save v2 (D22), at `/dungeon` (Home's **Enter the forest** / **Continue the forest · floor n**). **Save v2** holds the open run (seed, floor, waystone, each Uma's HP, MP and down, chests, rooms seen, fights, foes beaten, Springs), never the position; v1 migrates with `run: null` without moving `updatedAt`, and the server backs up the v1 document. **The run:** the danger meter (28 tiles on Normal, faster dashing, the start room safe) and Encounters (Normal, Half); the mini-boss and boss standing visible, fought on contact, gone once beaten; Springs (restore and revive, 2 h recharge); waystones (touched by walking up or arriving down the stairs) and wipes back to them, restored, keeping finds; chests once a run with stand-in rewards; the Party sheet with the Healer's field heals; **Auto-explore** to each unseen room, then beside the stairs, stopping near a visible foe, at low HP or with the floor explored; fights at the floor's level (Lv 1–5) with carried HP, Auto kept between them; stairs up and down; **Leave the forest**, **End the run**, **The forest is cleared**. **Each floor is recorded** as a measurement of kind `run` (minutes, fights, fps). Also **the fight's own pause with Flee** (D21, shipped first in [run 42523941994](https://github.com/luismlorenzana/uma-quest/actions/runs/42523941994)). Tests: save v2 parse, migration and round trip; the run's rules; a full party beating random fights, the mini-boss and the boss on Auto; Auto-explore visiting every room of every floor; the run director playing floors headless (explore with fights, Half, stairs, a wipe, the Spring, a chest, the mini-boss, the boss). Checked in the preview: a new run, Auto-explore through floor 1 with four fights won on Auto, down to floor 2, the floor's record synced, the save at v2 with the run, reopened beside the floor 2 waystone. Production: main 131.8 KB, the dungeon chunk 8.6 KB. [The deploy](https://github.com/luismlorenzana/uma-quest/actions/runs/42525775691) | `b613cdb` |
| Q9 | The fight screen (D20): the forest's battle set, the five on the right in two staggered columns, the foes on the left; each action's cues grouped into acts whose hits land on the sprite action's `impact` or `release` frames, repeating for extra hits; hurt, down (held), revive (`down` backwards), Break, phase and wave reactions; numbers where they land; held weapons at each frame's grip with the hand crop; `weary` under a quarter HP; the party strip, intents and shields; Attack, Skill, Guard, Limit; 1×/2×/4×, Auto, Skip; the result with HP carried out. The five as their callings' Tier 1 classes from a table frozen from uma-rpg (Lv 1–10); the forest's bestiary (beetle, wolf, sprout, the boar, the guardian) from the copied foe builder; stand-in foes, weapons and battle set. Tests: every cue in one group over many fights, every cue kind played, the shown HP equal to the engine's after every action, every act the screen builds accepted, the party winning over 80 % of random fights on Auto. Checked in the preview: an attack landing, a random fight and a boss fight (both phases) to victory, back to the room. The fight chunk is 40.5 KB. [The deploy](https://github.com/luismlorenzana/uma-quest/actions/runs/42522335595) | `1bb79d5` |
| Q10 | The dungeon generator (D18): five forest floors from a seed in `@quest/domain` (`generateDungeon`), rooms in slots on a 4 × 4 grid as a random tree with now and then a loop, a design a slot by role and sockets, walled one-tile corridors, every tile and piece reachable or the layout retried; the floor table (Springs on floors 1 and 3, the mini-boss on 3, the boss on 5, 2–3 chests); `fightSeed` for DN7. The forest's **18 designs** pass the room parser; **2,000 seeds (10,000 floors)** pass every check on their first layout. The builder cuts **front walls to a kerb** so the camera never loses the party; the test room's **Scene: Dungeon** walks the floors (28 draw calls). [The deploy](https://github.com/luismlorenzana/uma-quest/actions/runs/42517917756) | `2c8937f` |
| Q6 | Sprites in the engine (D16): batch 1 (106801 leading, 106701, 112901, 111501, 113401) loaded by outfit id from master data's `outfit-sprites` (release `4757517816a0`), hash-checked, cached by the service worker and kept a minute in memory; the atlas player (times at 1×/2×/4×, loops, holds, repeats; `impact`, `release`, `hold`, `end`), face patches on locked frames and blinks in the battle facing; every facing its own drawn action and turnaround stills; single file 0.8 tile apart; tint from the lights at her feet and a soft shadow; feet on the pixel grid; five code-drawn stand-ins until a set arrives. Checked in the preview against the local release: all five load, every facing plays its action, 28 draw calls with the effects. Production: main 131.1 KB, the stage's chunk 154.7 KB. [The deploy](https://github.com/luismlorenzana/uma-quest/actions/runs/42515741087). **The two measured plays are the open step;** their numbers join this row and Q4's | `9ab2c6f` |
| Q5 | The world builder and the kit spec (D15). **Formats** in `@quest/domain`: room designs (≤ 16 × 16, sockets, spots, tags; the step rule and reachability checked), town designs (buildings, paths, markers, props) and kit atlases (roles, sizes, required frames, a position-hash variant pick). **The builder:** only tops and south faces (the camera never turns), stairs as four steps, risers wherever the ground drops, upright prop cards, buildings from modules with roofs and signs, merged into a mesh a page; a sky and key light, the four nearest live lights, fog, tilt-shift and bloom off under battery saver. **The test room and a test town** from stand-in kits drawn in code (the pause menu's **Scene**): 20 draw calls with the effects, 4 without; walking by the step rule. [The kit spec](../design/kits.md) for ChatGPT; Q7 ready and [Q15](tasks/Q15-town-kit.md) written. Production: main 131.1 KB, the stage's chunk 150.8 KB. [The deploy](https://github.com/luismlorenzana/uma-quest/actions/runs/42515025901) | `cf91ad7` |
| Q4 | The stage (D14), at `/test-room` (Home's **Test room**): three.js **0.187.0** on demand; the turned stage (90° clockwise upright, touches and safe areas mapped through the turn); an orthographic camera pitched 35°, one texel a device pixel, sprites upright and stretched 1 / cos 35°, camera and foot snapped to the pixel grid; the floating stick, **A** and **Dash**, the keyboard; battery saver (30 fps, on by default on a phone); the pause menu with **Auto-walk** and **Measure 10 min**. **The recorder:** `Measurement` in `@quest/domain`, a Dexie queue, `POST`/`GET /api/measurements` → `measurements/{id}` in `quest` (no new resource, no index, never the save). Main JS **131.1 KB**, the stage's chunk **139.3 KB** gzip; `LAZY_MODULES` lists three.js, the stage and the fight engine. Checked in the preview: walking, collisions, the turn and its touch map, and a measured play reaching the local API. [The deploy](https://github.com/luismlorenzana/uma-quest/actions/runs/42512275589). KL1's [request](../design/kl1-request.md) handed to uma-platform; uma-rpg frozen (its D313). **The owner's measured play is the open step;** its numbers join this row | `094416f` |
| Q8 | The fight engine (D13): uma-rpg's engine copied at **35b4477** (engine v21) with its class and skill-tree rules, foe builder (`rpgFoe`), Class Ranks and tests, paths kept under `packages/domain/src/`; nothing imports uma-rpg. Five tests' inputs from uma-rpg's world, balance party and Rift are frozen into `frozen-world.fixture.json`, generated from uma-rpg's own source; the v14–v20 replays come with their JSON. **DN12:** `BattleAlly.hp` carries HP in (absent: full, so every copied fight replays unchanged), a downed Uma can't act, an all-down party is refused; `fightCarry`/`withCarry` between fights. **DN13:** `fieldSkills` and `castInField` cast a mend or revive outside a fight for its MP, through the engine's own support code (the same amount as in a fight). `@quest/domain/fight` keeps it out of the main bundle (130.4 KB, unchanged). 427 domain tests pass. The manual's [fights.md](../game/fights.md) lists every event the screen draws, for Q9 and Q16. [The deploy](https://github.com/luismlorenzana/uma-quest/actions/runs/42510031604) | `d78e667` |
| Q3 | The HD-2D research moved here (D12): [hd2d.md](../design/hd2d.md) and [its page](../design/previews/hd2d.html), every HD call with a "Here" column (HD1, HD2, HD4 and HD9 revised; HD3, HD5, HD6 and HD10 kept; HD7 done; HD8 moot), linked from the plan and the brief. uma-rpg's copy is a pointer (its D312, `35b4477`), on the owner's go | `this commit` |
| Q14 | The hello app (D11): uma-rpg's stack copied at 30a322a: uma-kit's sign-in gates and **Update ready · Restart**, Home in the kit's frame (account, save state, revision, master data's version, the farm link, Sync now; the build id in the menu), the PWA install with a generated gold-Q icon. **Save v1** local first in Dexie, synced through `GET`/`PUT /api/save` into `saves/{uid}` in `quest`, with uma-rpg's revisions, conflict rule, safety copies, `saveRescues` and `saveBackups`. Initial JS 130.4 KB gzip. Locally the save round-tripped as revision 1 through the dev store. [The deploy](https://github.com/luismlorenzana/uma-quest/actions/runs/42507246899) passed every check (the [first run](https://github.com/luismlorenzana/uma-quest/actions/runs/42507160549) failed the icon check on Linux and was fixed forward). **The owner's phone check passed** (2026-11-08): installed, signed in, `saves/{uid}` at revision 1, and the first signed-in `/api/farm-check` answered 200, the parcel ping's live ok (SL14). **Update ready · Restart** checked on Q8's deploy: the previous build showed the prompt with the new worker waiting, and Restart loaded the new bundle. The manual starts: [architecture.md](../game/architecture.md) | `16a2522`, `c0c10a6` |
| Q2 | The cloud, the pipeline and the ping (D7): `infra/bootstrap.sh` made every piece (database `quest`, `quest-api-runtime`, images `quest`, `quest-api`, `quest-deploy`, provider `uma-quest`, site `uma-quest`, web app, authorized domain, `gs://uma-quest-content`). [The first deploy](https://github.com/luismlorenzana/uma-quest/actions/runs/42499042186) passed every check: health 200 with the commit directly and through the site, `/api/save` 401, the shell `no-cache`, uma-rpg still answering. Every isolation cell came back as planned ([infrastructure.md](../technical/infrastructure.md)). `/api/farm-check` signs in to farm-api as `quest-api-runtime`; its four tests pass, and it answers 401 without the owner's token. **The live ok waits on Q14's sign-in:** the first signed-in call is the check. The budget still lists the project | `9d86de5` |
| Q1 | The workspace and its checks (D6): pnpm 10.33.0 and turbo; `@quest/web`, `@quest/api` and `@quest/domain`, installing uma-data 1.4.0, uma-kit 0.17.0, uma-work 0.1.0, uma-server 0.2.0 and uma-art 2.21.0; lint, tests, build, the 180 KB size check (69.4 KB) and the private-content guard; CI's verify job. Locally with the guard on: health 200, save 401, farm-check 401, the page and its proxied health on :5184 | `this commit` |

## How a packet reads

Each packet stands alone:
- **Why** the work matters;
- **Context:** what to read and what exists;
- **Decisions made:** the decisions already taken;
- **Do:** the work;
- **Done when:** checks anyone can run;
- **Deliver:** the commit or pull request, and how to flag it done.

A worker decides anything a packet leaves open, records it under Decisions, and logs the packet's D-decision in
[decisions.md](../decisions.md) (fetch `main` first for the number).
