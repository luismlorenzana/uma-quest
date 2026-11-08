# uma-quest — working notes for Claude

- Before working here, read the cross-game plan in the sibling repo: `../uma-platform/docs/architecture.md`,
  `roadmap.md` and `decisions.md` (also on GitHub at `luismlorenzana/uma-platform`).
- **The current initiative is [the first slice](docs/design/first-slice.md):** its requirements and every planned task.
  Packets are written from it, one per task, keeping its ids.
- **Start with [docs/handoff/README.md](docs/handoff/README.md):** the current phase, the packet queue and the owner's
  steps. The plan is [docs/design/plan.md](docs/design/plan.md) and the campaign
  [docs/design/campaign.md](docs/design/campaign.md); their calls keep their ids (NG, DN, CM, and IN for the cloud).
  New decisions go in `docs/decisions.md` from D9 (fetch `main` first). Packets are Q-numbered from Q18 (Q3–Q17 are the first slice's).
- **`docs/game/` is the manual of the game as built.** It starts with Q14. Every rule change keeps it in step.
- This game stands alone: its own save, rules and economy. It reads master data from uma-platform by stable IDs only,
  and never imports from uma-rpg, uma-racer or uma-farm at runtime.
  - Code taken from uma-rpg (the fight engine, Q8) is copied at a recorded commit with its tests.
  - Its consumables arrive from uma-farm as one-way parcels through its API (P89, D4).
- Shared changes (master data schema, shared packages, uma-kit's frame and a landscape layout, original art) happen in a
  uma-platform session as a request ([change protocol](https://github.com/luismlorenzana/uma-platform/blob/main/docs/change-protocol.md)),
  never a fork here.
- **Original-game content never goes in git:** no master data, names, Uma art or stories.
  - Stories are private, in `gs://uma-quest-content` and the ignored `content/`.
  - Uma sprites derive from original art, so they are private too: they live in master data's private release, never
    in uma-art or git.
  - Check `git status` before every commit. `scripts/check-private-content.test.mjs` runs in CI.
- **Sprites are uma-platform's** (P91, D5): the format and the pipeline are its `docs/sprites/`, every set is published in
  master data's `outfit-sprites` family, and this game loads them by outfit id. Wave 1 is its batch 1. The HD-2D
  research (HD1–HD10) stays in uma-rpg until H168 closes; Q3 then moves it here.
- **Claude commits and pushes to `main`** in Conventional Commits style. Delegated agents use a branch and a pull request.
  Claude merges and deploys its own packets unasked; ChatGPT may merge its own. When Claude reviews a ChatGPT pull
  request, it sends back only must-fixes (a broken rule, original-game content, a failing check, a real bug).
- **Art is ChatGPT's end to end:** every art packet goes to ChatGPT, which draws, merges, versions and publishes the
  uma-art release. The uma-quest packet that first uses the art pins it. Claude never publishes uma-art. If a ChatGPT
  code packet blocks a release, Claude takes it; art stays ChatGPT's.

## How the owner works

- **No open questions:** decide with a recommendation when a sensible default exists, and log it.
- **Plain answers:** answer the literal question first. Prefer the smallest fix over a redesign, and use a task table
  when work spreads.
- **Scope:** build the owner's spec literally, with no inherited filters. Deferred topics are discussion only.
- **The owner runs nothing:** never hand them a command. Ask a one-line go-ahead before a production publish, then run it
  yourself. Creating cloud resources, changing IAM and anything public need their go.
- **Reviews and status messages:**
  - list every HTML page and doc as a clickable link;
  - present every call (its id and one line), not highlights.
- **Docs:** clear, visual, full depth, each with a desktop HTML page. uma-rpg's
  `docs/design/tier-rework/class-progression.md` is the bar.
- **Lean assets:** features first, and the cheapest art that looks fine; no heavy pipelines.
- **Cloud cost up front:** a free-tier cost table whenever a cloud resource is added.
- **Production saves:**
  - never move `save.account.updatedAt`;
  - never write into a save from a server;
  - a stale server date means stop and ask.

  These come from uma-rpg's 2026-10-30 incident, where a hand grant wiped unsynced progress.

## Building and running

Nothing runs yet. Q1 adds the workspace and its commands (in `AGENTS.md`), and `.claude/launch.json` with `quest-api`
(:8091) and `quest-web` (:5184). The preview pane can't screenshot WebGL: once three.js arrives (Q4), check scenes on a
canvas fallback, or ask the owner for a phone check.

## Production (from Q2)

[docs/technical/infrastructure.md](docs/technical/infrastructure.md) has every value. The cloud lives in GCP project
`uma-rpg`, beside uma-rpg and uma-farm, each app isolated: site https://uma-quest.web.app, Cloud Run `quest-api`, and
Firestore database `quest`. From Q2, every push to `main` verifies and deploys; watch it with
`gh run watch <id> -R luismlorenzana/uma-quest --exit-status`.

**Never change the active gcloud account.** Scope commands with
`CLOUDSDK_ACTIVE_CONFIG_NAME=default CLOUDSDK_CORE_PROJECT=uma-rpg`, and never run `gcloud config set`. Never touch
uma-rpg's or uma-farm's pieces in that project. Never type credentials into sign-in pages.
