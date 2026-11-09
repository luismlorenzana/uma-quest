# uma-quest: the plan

> **Status: 2026-11-07. The repo exists and this plan lives in it** (moved from uma-rpg, D2). Phase 0 is done and
> Phase 1 is three packets in [the handoff](../handoff/README.md): **Q1**, the workspace, is ready now; **Q2**, the cloud,
> waits on uma-rpg's hardening (H169) and the owner's go; **Q14**, the hello app, follows Q2 (D3).
>
> **2026-11-08 (D8):** Phases 2–4 are now planned task by task in [first-slice.md](first-slice.md): Q3–Q13 as below,
> plus the art packets Q15 and Q16, and Phase 4's design spec as Q17. Phase 1's Q1 and Q2 are done.
>
> The owner split the HD-2D initiative into its own game, **uma-quest**, rather than rebuild uma-rpg. It has:
> - a new 3D engine;
> - an authored story campaign with several parties on their own quests instead of gacha and collection;
> - consumable items;
> - the dungeon approach, with new leveling and balance;
> - one long run to level 50.
>
> The game lives in the `uma-rpg` GCP project beside uma-rpg and uma-farm, each app isolated
> ([the cloud plan](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/cloud/plan.md), IN1–IN26). This page is the order of work. Visual page:
> [previews/plan.html](previews/plan.html).
>
> **The campaign is a travelers RPG,** in [campaign.md](campaign.md) (CM1–CM36):
> - 100 travelers, one per selected outfit, sharing 65 five-chapter stories;
> - persisted towns;
> - shared dungeons whose boss follows the lead;
> - waves of five travelers.
>
> It revises NG2, NG3, NG7, DN1, DN2, DN5 and DN10 below. Phases 3, 5 and 6 changed with it, and it added Phase 7.

## The short answer

- **Phase 0 (docs):** done. The platform logs the fourth and fifth games, their shared project and three.js (P88–P90).
  uma-rpg stays open until Phase 2 starts, then freezes (NG13, uma-rpg D308).
- **Phase 1 (the repo, the cloud and the hello app):**
  - Q1: the workspace and its checks;
  - Q2: the cloud inside the `uma-rpg` project, its pipeline, and the parcel ping to uma-farm;
  - Q14: the hello app, on your iPhone's Home Screen, signed in, with a save synced and uma-rpg untouched.
- **Phase 2 (the engine):** three.js, the sideways stage, the camera, pixel-exact sprites, the tile-built 3D world and
  the stick, with stand-in art, measured on your iPhone.
- **Phase 3 (the slice):** one generated dungeon in one biome, five Umas in single file, random battles cutting to a
  3D fight on uma-rpg's copied fight engine, HP carrying, a mini-boss, a Spring and a waystone; then one town and one
  stand-in chapter that ends in that dungeon with its own boss. You play it and we measure it.
- **Phase 4 (the design spec)** runs beside Phases 2 and 3 and is finished with the slice's numbers. **Phase 5** is band
  1 with wave 1's five chapter 1s, **Phase 6** the run to level 50 for wave 1, and **Phase 7** the other nineteen waves of
  travelers ([campaign.md](campaign.md)).
- **Your steps:**
  - one word: make the repo public (IN14) or keep it private;
  - five package-access entries on GitHub for Q1;
  - a go for the cloud, then two sign-in entries in the Cloud console for Q2.

  Everything else is mine, or ChatGPT's for the art.

## The calls

This repo's decision log adopts these with their ids (D1). NG1–NG12 were proposed in chat; NG1 and NG9 are revised here.

| Id | Call |
|---|---|
| NG1 | The name is **uma-quest**: a **public** repo `luismlorenzana/uma-quest`, like uma-rpg and uma-platform. Public repos run GitHub Actions free, and no original-game content goes in git anyway. *Created private on 2026-11-07, public on the owner's word (D1)* |
| NG2 | *Revised by [campaign.md](campaign.md) CM1–CM13 and CM32:* all 100 selected outfits are travelers, playable from the start; a character's outfits share her story of five chapters, one per ten levels; no tickets or gacha; stories ship in waves of five |
| NG3 | *Revised by CM16:* stories are private content in `gs://uma-quest-content`; git holds the script format, the tale skeletons and a stand-in chapter. Names and art come from master data at run time |
| NG4 | One climb from Lv 1 to 50: no tiers, no Ascend |
| NG5 | three.js draws towns, dungeons and fights; no Phaser. Menus are uma-kit's React screens over the canvas |
| NG6 | Landscape throughout, on the turned stage (iOS can't lock a web app's orientation). uma-kit's landscape layout comes from a platform kit release, never a fork |
| NG7 | The loop is town → chapter → dungeon → the lead's boss (CM10). Umas in no party work jobs on `uma-work`; consumables become a main crafting output beside gear |
| NG8 | A fresh save v1, local first (Dexie), synced through `uma-server`. Nothing carries over from uma-rpg (P4) |
| NG9 | **The cloud lives in the `uma-rpg` GCP project** (revised from "its own project"): its own Hosting site, Cloud Run service, Firestore database and deploy identity |
| NG10 | The dungeon calls DN1–DN28 ([below](#the-starting-dungeon-calls)) are the starting design, without DN1's Party Hall change and DN19's migration; DN1, DN2, DN5 and DN10 are revised by campaign.md |
| NG11 | uma-platform logs two P-decisions at the next free numbers (P86 and P87 went to art releases; see the [cloud plan](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/cloud/plan.md), IN24): the fourth game, sharing the `uma-rpg` project, amending P2 and P13; and three.js for uma-quest, amending P14. Also a roadmap row. *Logged as P88 and P90, with P89 for uma-farm, on 2026-11-07* |
| NG12 | The order: Phase 0, then infrastructure, the engine and the slice; the design spec alongside |
| NG13 | uma-rpg is **frozen, still live**: production stays up and gets bug fixes only. Its CLAUDE.md, README and handoff queue say so. *From the start of Phase 2 (uma-rpg D308)* |
| NG14 | uma-quest numbers packets Q1, Q2 … and decisions from D1. uma-rpg's H168 (the sprite sample) moves across as Q3, with the walking directions added and the Summoner in her selected outfit 100703 (CM34). *Q3 starts once H168 closes in uma-rpg (D2); Q14 is the hello app (D3). Revised by D5: the sprite format and every set are uma-platform's pipeline (P91), so Q3 only moves the HD-2D research; the walking directions are uma-platform's UA7, and wave 1 is its batch 1* |
| NG15 | **Isolation inside the shared project:** quest-api's account can reach only the `quest` database; the deployer only its own service, image repository and runtime account; every Hosting deploy names its site |
| NG16 | Local ports: quest-api on :8091 and quest-web on :5184, beside uma-rpg's :8081 and :5174, so both can run at once |
| NG17 | Main JS ≤ 180 KB gzip, the platform's rule. three.js and every scene load on demand |
| NG18 | Every push to `main` checks and deploys, as in uma-rpg, so you play each step at `uma-quest.web.app` |

## Phase 0: decisions and the move (done, 2026-11-07)

1. **uma-platform:** P88 (three apps in the `uma-rpg` project, amending P2 and P13), P89 (uma-farm and one-way parcels,
   amending P3) and P90 (three.js for uma-quest, amending P14). Also the repos table, the master-data readers and roadmap
   rows. The landscape kit layout is a future "Both apps" request, here for a third app.
2. **uma-rpg:** D308 (the project hosts the other two apps, H169's hardening, the move); its uma-quest docs point here.
   The sprite spec, the HD-2D research and H168 stay there while ChatGPT finishes H168 (D2).

## Phase 1: the repo, the cloud and the hello app (Claude, S + M + M)

The cloud plan ([uma-rpg](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/cloud/plan.md), IN1–IN26) sets up the infrastructure of all three apps. Its Steps 2–4
are uma-quest's Q1 and Q2 here; the hello app is the bootstrap that follows (D3). Each packet stands alone in
[docs/handoff/tasks/](../handoff/tasks/).

| Id | What | Needs | The owner |
|---|---|---|---|
| Q1 | [The workspace and its checks](../handoff/tasks/Q1-workspace.md): pnpm, turbo, `@quest/web`, `@quest/api` and `@quest/domain` as placeholders installing all five packages; lint, test, build, the size and private-content checks; local ports 8091 and 5184 | — | Five GitHub package-access entries |
| Q2 | [The cloud, the pipeline and the parcel ping](../handoff/tasks/Q2-cloud.md): `infra/bootstrap.sh`'s nine pieces, the deploy workflow, the site check, the parcel ping to `farm-api`, the isolation matrix's uma-quest rows | Q1, uma-rpg H169, uma-farm F2 for the ping | The go for the cloud; two sign-in entries |
| Q14 | [The hello app](../game/architecture.md) (done, D11): uma-rpg's stack, Google sign-in, save v1 in Dexie synced through `uma-server`, the update prompt, the Home Screen install | Q2 | The phone check |

**Exit:** uma-quest on your iPhone's Home Screen, signed in, its save synced, and uma-rpg and uma-farm untouched.

**What the cloud adds:** the cloud plan's bill covers all three apps, under $1 a month added, most likely under 25 cents.
uma-quest's share is the `quest` database and its point-in-time recovery (a few cents) and nothing else: the site,
`quest-api`, the images and `gs://uma-quest-content` stay inside free tiers.

## Phase 2: the engine (Claude, L)

Stand-in art throughout: coloured blocks and a stand-in Uma drawn to the sprite spec's cell and anchors.
The research behind the engine, its calls HD1–HD10 and what became of each, is [hd2d.md](hd2d.md) (moved from uma-rpg
by Q3, D12).

- **Q4, the stage:** three.js (0.187 today, pinned when the packet starts), loaded on demand. The turned stage: the
  scene always draws landscape, and in portrait it turns itself, with touches mapped through the turn and the safe areas
  kept. An orthographic camera tilted down that follows the leader; sprites at whole device pixels (4 px a sprite pixel
  on your iPhone). The floating stick on the left half, Interact and Dash on the right, the keyboard on a desktop.
  Battery saver on by default on a phone: 30 fps, no blur or glow. uma-kit's React screens drawn over the canvas.
- **Q5, the world builder and the kit format:** code builds the 3D world from tiles in a 2D kit atlas (floors, walls,
  edges, stairs) plus flat sprite props (trees, rocks, torches, chests); light painted into the kit, a few live lights
  near you, fog, and optional tilt-shift and bloom. The same builder makes towns from a town kit. The **kit spec**, so
  ChatGPT can draw a biome kit and a town kit as 2D art.
- **Q6, sprites in the engine:** sets loaded from master data's `outfit-sprites` family (uma-platform's UA4 and UA5, D5), the format's atlas, the face layer and its blinks, the leader and four followers in
  single file, scene-light tint and soft shadows. It runs the stand-in, then batch 1's published sets (D5).

**Exit:** a test room on your iPhone at a steady frame rate, with the battery drain per ten minutes, load time and chunk
size written down.

**Art beside it (ChatGPT):** uma-platform's sprite pipeline (P91, D5) draws batch 1's walking, running, `weary` and emotes
(UA7) and publishes the sets (UA5) before Q6. Q3 moves the HD-2D research once H168 closes. Q7, the first biome kit,
starts once Q5's kit spec exists.

## Phase 3: the slice (Claude, L)

- **Q8, the fight engine:** uma-rpg's `packages/domain/src/rpg/battle` copied at a recorded commit with its tests, with the
  class and skill-tree rules it needs. Then uma-quest's first rule changes: fights start with carried HP and downed Umas
  (DN12), and heals can be cast outside fights (DN13).
- **Q9, the fight screen:** the biome's battle set from the kit, five Umas against the foes, every fight event drawn with
  the spec's actions and timings.
- **Q10, the dungeon generator:** one biome's room designs, five floors, reachability checked, the same seed always the
  same layout (DN6).
- **Q11, the dungeon screen:** random battles with the danger meter (DN7, DN8), the mini-boss and boss standing visible
  (DN9), the Spring and waystones (DN15, DN16), chests, auto-explore (DN26), a run saved without its position (DN18).
- **Q12, the town and the story runner:** one kit-built town with an inn, a shop and a few townsfolk walking; the scene
  runner (CM17: lines, portraits, emotes, camera beats, flags); the world map screen with the town and the dungeon
  (CM24); one stand-in chapter whose boss takes the dungeon's boss room (CM26).
- **Q13, measured:** you play it at `uma-quest.web.app`. We write down minutes and fights a floor, minutes a chapter,
  frame rate, battery and load times, and they set the design's numbers.

## Phase 4: the design spec (Claude, docs, M)

**Drafted as [spec/](spec/README.md) (Q17, D26):** seven parts, SP1–SP79, finished with Q13's numbers.

Starts beside Phase 2; finished with the slice's numbers. In `docs/design/`, with preview pages at
[class-progression.md](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/tier-rework/class-progression.md)'s standard:
- the campaign: [campaign.md](campaign.md) settled with the slice's numbers, the world map's 25 zones and their biomes,
  and wave 1's five story bibles for your read;
- growth: the EXP curve to 50, Job Points (DN11), the classes (from Classes v3 and the Tier 2 work);
- dungeons: the DN calls settled, the generator's rules, the hand-made capitals;
- economy and crafting: consumables, the workbench, weapon materials (DN20, DN21), jobs;
- save v1's shape, and the screens: town, menus, party, quest log;
- the queue of packets for Phase 5.

## Phases 5, 6 and 7

- **Phase 5, band 1 (XL):** the Hub and the five inner towns, band 1's ten dungeons and their resident bosses, the party
  menu, the quest log, wave 1's five chapter 1s, consumables and crafting, jobs, sync. Art: wave 1's sprites, then every
  traveler as she's drawn, band 1's townsfolk, kits and bestiary.
- **Phase 6, to level 50 (XL):** bands 2–5 (20 towns, 40 dungeons, the five hand-made ones), wave 1's chapters 2–5, the
  balance across the whole run.
- **Phase 7, the cast (ongoing):** waves 2–20, five travelers a wave in your tier order, each a full run of 25 chapters.
  A wave writes only the characters not yet written, and you read its bibles before its chapters are written.

## Risks

| Risk | What keeps it small |
|---|---|
| A project-wide mistake hits both games | Separate service accounts and databases; scripted, idempotent setup; never delete the `uma-rpg` project, even if uma-rpg is retired |
| A uma-quest Hosting deploy lands on uma-rpg's site | The deploy names `hosting:uma-quest`, and CI fails if `firebase.json` doesn't name that site |
| WebGL on the iPhone is too slow or drains the battery | Phase 2 measures it on a test room before any content is made |
| The art volume (100 travelers at 118 frames, 70 townsfolk at 45, 16 kits, a bestiary) | uma-platform's pipeline (P91): batches of five, one a wave, measured on batch 1; travelers drawn in your tier order; bosses share bodies (CM27) |
| The writing volume (325 chapters, about 650,000 words) | Waves of five, each a full run; one wave's bibles read before its chapters are written (CM18, CM32) |
| uma-kit has no landscape layout | A kit request to uma-platform during Phase 2; the slice can draw its few menus itself until then |

## The starting dungeon calls

Proposed in chat for uma-rpg on 2026-11-06 and carried here as uma-quest's starting design (NG10). Phase 4 settles them.

| Id | Call |
|---|---|
| DN1 | Only Umas with sprites fight. *Revised by CM1 and CM2: the 100 outfits are the travelers, a character's outfits sharing her story. The Party Hall change is moot here* |
| DN2 | *Revised by CM19, CM20 and CM25:* 25 zones of a town and two dungeons, ten dungeons a band, each at one suggested level |
| DN3 | Any party may walk any dungeon; no cap |
| DN4 | The first party to clear a dungeon claims it; every Uma who clears it joins its register, and her profile shows her path |
| DN5 | *Revised by CM29:* one hand-made dungeon in each region's outer zone; the rest are generated |
| DN6 | Other dungeons are generated from fixed seeds, from 15–25 room designs a biome, with every room reachable |
| DN7 | Random battles with a visible danger meter; each fight's foes come from the dungeon's seed and the fight's number |
| DN8 | An Encounters setting: normal or half |
| DN9 | Only mini-bosses and bosses stand visible on the field |
| DN10 | *Revised by CM30:* a party's five chapters and their dungeons take it through a band, about two levels a chapter |
| DN11 | Job Points: wins pay each Uma into her own pool, spent on any class she holds or can open |
| DN12 | In dungeons HP and MP carry between fights, and a downed Uma stays down until revived |
| DN13 | Heals and revives can be cast outside fights for their MP |
| DN14 | Field items from the Farm's surplus: a tonic, a party meal and a revive; no MP item |
| DN15 | Springs at the entrance and floor 3, each recharging in 2 h separately for each party |
| DN16 | A wipe returns the party to its last waystone, restored, keeping what it found |
| DN17 | One open dungeon run a party, several parties inside at once, one open fight in the world |
| DN18 | A run saves its floor, waystone, each Uma's HP, MP and state, chests, rooms seen and fight count; never its position |
| DN19 | *Moot here: uma-rpg's live-world migration* |
| DN20 | Weapons gated by dungeon materials, not by level |
| DN21 | A continent's ten dungeons pair with the ten weapon kinds; mini-bosses and bosses drop their grades' materials |
| DN22 | Chests per party; the map of rooms seen shared by the dungeon |
| DN23 | Pay goes by foe level; first-clear and replay bonuses move to bosses and chests; Sweeps resolve a cleared floor's fights |
| DN24 | All five walk single file, the others in the leader's footsteps |
| DN25 | Every fighting Uma needs walking frames in three new directions, never mirrored |
| DN26 | A floating stick, Interact and Dash; Auto-explore stops at mini-bosses, bosses, low HP or a fully explored floor |
| DN27 | Battery saver on by default on phones; the 3D engine loads only when needed |
| DN28 | A biome kit is 2D art; code builds the 3D shapes from its tiles |
