# Handoff: open work

> **Status: 2026-11-08, after D7.** The workspace and the cloud are live at https://uma-quest.web.app (Q1, Q2). Next is Q14, the hello app.
> **The current phase is Phase 1: the repo, the cloud and the hello app** ([the plan](../design/plan.md#phase-1-the-repo-the-cloud-and-the-hello-app-claude-s--m--m)).
>
> - **The manual of the game as built** will be [docs/game/](../game/README.md). It starts with Q14.
> - Each task is a self-contained packet in [tasks/](tasks/). Start a worker, Claude or ChatGPT, with uma-platform's
>   [master prompt](https://github.com/luismlorenzana/uma-platform/blob/main/docs/handoff/master-prompt.md) and name the
>   packet: "Take Q1".
> - Workers decide what a packet leaves open, record it, and flag their own packets done: delete the packet and add a
>   Done row below. Claude merges and deploys its own finished packets; ChatGPT merges its own.

## Phase 1: the repo, the cloud and the hello app

Packet ids continue from Q15 (Q3–Q13 are the plan's); decision numbers from D8.

| Id | What | Who | Size | Needs | State |
|---|---|---|---|---|---|
| Q14 | [The hello app](tasks/Q14-hello-app.md): uma-rpg's stack, Google sign-in, save v1 synced, the update prompt, the Home Screen | Claude | M | Q2 ✓; the owner's two sign-in entries | **Ready** once the entries are in |

**Order:** Q1 and Q2 are done (D6, D7), after uma-rpg's H169 and beside uma-farm's F1 and F2. Q14 is next; its first
signed-in call is also the parcel ping's live check.

## Later phases

Each phase's packets are written when it starts, from [the plan](../design/plan.md):

| Id | What | Who | Needs |
|---|---|---|---|
| Q3 | The HD-2D research (HD1–HD10) moves here from uma-rpg. The sprite format, the walking directions and every set are uma-platform's pipeline (P91, D5) | Claude | H168 closed in uma-rpg (D2) |
| Q4–Q6 | Phase 2, the engine: the stage, the world builder and the kit spec, sprites in the engine | Claude | Q14 |
| Q7 | Art: the first biome kit | ChatGPT | Q5's kit spec |
| Q8–Q13 | Phase 3, the slice: the fight engine copied, the fight screen, the dungeon generator and screen, a town and the story runner, measured | Claude | Phase 2 |
| — | Phase 4, the design spec, beside Phases 2 and 3 | Claude | — |

## Across the repos

- **uma-rpg:** H169 (its project hardened) is done (uma-rpg D311). Its freeze (NG13) starts with Phase 2 (uma-rpg D308).
- **uma-farm:** F2 brings `farm-api`'s ping, with `quest-api-runtime` on its list. Parcels of DN14's consumables follow
  Phase 4's item list (D4, P89).
- **uma-platform:**
  - P88–P90 are logged;
  - the sprite pipeline (P91, [UA1–UA10](https://github.com/luismlorenzana/uma-platform/blob/main/docs/handoff/README.md#uma-sprites-the-pipeline-ua)): batch 1 is wave 1, UA7 draws its walking every way, `weary` and emotes, and UA5 publishes it before Q6;
  - the landscape kit layout (NG6) is a request there during Phase 2;
  - `uma-post`, the parcel format, comes with uma-farm's parcels.

## The owner's steps

| When | What |
|---|---|
| ~~Now~~ Done 2026-11-08 | **Kept private** (the owner's word; D-decision below). One word: make the repo public (NG1, IN14, free Actions minutes) or keep it private |
| ~~For Q1's CI~~ Done 2026-11-08 | On GitHub, for `uma-data`, `uma-kit`, `uma-work`, `uma-server` and `uma-art`: Package settings → **Manage Actions access** → add `uma-quest` with **Read** |
| ~~Q2~~ Go given 2026-11-08 | ~~The go for the cloud~~; **still yours:** the two sign-in entries for `uma-quest.web.app` in the Cloud console |
| Q14 | The phone check: install, sign in, see the save sync |

## Done

Packets finished go here, newest first.

| Id | Task | Commit |
|---|---|---|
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
