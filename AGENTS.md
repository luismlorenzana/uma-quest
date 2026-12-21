# AGENTS.md — guide for AI coding agents

uma-quest is a personal, never-distributed HD-2D travelers RPG inspired by *Umamusume: Pretty Derby*, played on the
owner's iPhone as a Home Screen web app, in landscape. Read this before changing anything.

## Read first

1. `docs/roadmap.md`: where the game stands, the milestones and their work. Your task is a packet in `docs/tasks/`.
2. `docs/game.md`: every rule the game plays by today. Look a rule up there first; a rule change updates it in the same
   change.
3. `docs/technical/`: how it's built. The cross-game plan is uma-platform's `docs/architecture.md`.
4. `content/story-authoring/CANON.md` (local only): the shared story canon's calls this game's code carries. It's a
   link to `../uma-story-authoring/content/quest/`, with a copy of the canon pages in `canon/` beside it (their
   home is uma-platform's `docs/canon`). Never commit or copy from it. The map of the whole workspace is uma-platform's
   `docs/ecosystem/README.md`.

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
- **No logs to append:** there is no decision log. A finished packet is deleted in the commit that finishes it, its row
  removed from the roadmap, and docs/game.md updated for any rule it changed.

## Commands

Node 22+ and pnpm 10. The `@luismlorenzana/*` packages come from GitHub Packages, so export
`NODE_AUTH_TOKEN=$(gh auth token)` before installing.

| Command | What |
|---|---|
| `pnpm install` | Install the workspace |
| `pnpm lint` | Type-check every package |
| `pnpm test` | The script checks (size, private content, hosting site, icons) and the tools' tests, then every package's Vitest |
| `pnpm build` | Build everything; the web build ends with the 180 KB size check |
| `pnpm api` | The API on :8091, auth off (`AUTH_MODE=disabled`) |
| `pnpm web` | The web app on :5184, `/api` proxied to :8091 |

The preview pane starts both from `.claude/launch.json` (`quest-api`, `quest-web`). To try the guard locally, run the
built API with `ALLOWED_EMAIL` set and no `AUTH_MODE`.

## Conventions

- TypeScript strict with `noUncheckedIndexedAccess`; Vitest next to the code; no network in tests.
- **Landscape throughout, on the turned stage:** the scene draws in landscape and turns itself when the phone is in
  portrait. Targets are 44 pt, with safe areas and `h-dvh`.
- **Main JS ≤ 180 KB gzip.** three.js and every scene load on demand.
- **Player-facing text is short:** labels, counts, buttons and plain empty states. Explanations go behind a help button.
- Conventional Commits; the body explains why.
