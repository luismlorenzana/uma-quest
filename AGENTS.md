# AGENTS.md — guide for AI coding agents

uma-quest is a personal, never-distributed HD-2D travelers RPG inspired by *Umamusume: Pretty Derby*, played on the
owner's iPhone as a Home Screen web app, in landscape. Read this before changing anything.

## Read first

1. `docs/handoff/README.md`: the current phase and its queue. Your task is a packet in `docs/handoff/tasks/`.
   The current initiative's brief is `docs/design/first-slice.md`: every planned task, its requirements and its checks.
2. `docs/game/`: the manual of the game as built. It is empty until Q14; after that, look up any rule or screen there first.
3. `docs/design/`: the plan and the campaign, their specs and intent. When a design changes a rule, update the manual in the
   same change.
4. `docs/decisions.md` (append-only, from D1), and the cross-game plan in uma-platform `docs/architecture.md`.

## Hard rules

- **Original-game content never goes in git.**
  - Master data comes from uma-platform's private release, test fixtures from `@luismlorenzana/uma-data/testing`, and
    stories from `gs://uma-quest-content` or the ignored `content/`.
  - Screenshots showing original art stay local.
  - `scripts/check-private-content.test.mjs` runs in CI.
- **Don't push to `main`.** Work on `feat/…`, `fix/…` or `docs/…` and open a pull request. CI must pass.
- **Owner-authorized agent delivery:** use `gh` only for GitHub. After CI passes, merge the pull request and publish any
  needed uma-art release; no further owner approval is needed. Never bypass repository protection. Use worktrees outside
  `~/workspace`, and remove them after merging, preserving unfinished work.
- **Don't touch production infrastructure** unless your task says so: `.github/workflows/`, `infra/`, `firebase.json`,
  `.env.production` and `apps/api/Dockerfile`. GCP project `uma-rpg` also runs uma-rpg and uma-farm: never touch their
  pieces.
- **Never import from uma-rpg, uma-racer or uma-farm.** Code taken from uma-rpg is copied at a recorded commit, with its
  tests.
- **Logs:** append decision rows and never edit old ones. A finished packet is deleted in the commit that finishes it,
  with a Done row in the handoff README.

## Commands

Node 22+ and pnpm 10. The `@luismlorenzana/*` packages come from GitHub Packages, so export
`NODE_AUTH_TOKEN=$(gh auth token)` before installing.

| Command | What |
|---|---|
| `pnpm install` | Install the workspace |
| `pnpm lint` | Type-check every package |
| `pnpm test` | The script checks (size, private content), then every package's Vitest |
| `pnpm build` | Build everything; the web build ends with the 180 KB size check |
| `pnpm api` | The API on :8091, auth off (`AUTH_MODE=disabled`) |
| `pnpm web` | The web app on :5184, `/api` proxied to :8091 |

The preview pane starts both from `.claude/launch.json` (`quest-api`, `quest-web`). To try the guard locally, run the
built API with `ALLOWED_EMAIL` set and no `AUTH_MODE`.

## Conventions

- TypeScript strict with `noUncheckedIndexedAccess`; Vitest next to the code; no network in tests.
- **Landscape throughout, on the turned stage (NG6):** the scene draws in landscape and turns itself when the phone is in
  portrait. Targets are 44 pt, with safe areas and `h-dvh`.
- **Main JS ≤ 180 KB gzip.** three.js and every scene load on demand (NG17).
- **Player-facing text is short:** labels, counts, buttons and plain empty states. Explanations go behind a help button.
- Conventional Commits; the body explains why.
