# AGENTS.md — guide for AI coding agents

uma-quest is a personal HD-2D travelers RPG, played on the owner's iPhone as a landscape Home Screen app. **The site is
live since M1's stop:** it serves the new game as far as the milestones have taken it, and the rest is built from the
packets, in `apps/web`. Read this before changing
anything.

## Read first

1. Your GitHub issue, uma-platform's roadmap (`../uma-platform/docs/ecosystem/roadmap.md`) and its dispatch guide
   (`docs/ecosystem/dispatch.md` there): what's being built, in what order, and how to claim a packet. Every task is an
   issue in this repo.
2. The creative canon (local only), in the private sibling workspace `../uma-canon`: the shared pages in `pages/` and
   this game's own canon in `games/quest/`. `content/story-authoring/CANON.md` (a link into the Quest book) says how to
   read it. Never commit or copy from either. Where a packet and the canon differ, the canon wins.
3. The spec page of the system you're changing, in [docs/](docs/README.md): `rpg/definition.md` is the battle,
   `foes.md` the ten powers, and `look.md` the look and the words.
4. `packages/rules/README.md` (what's built of the battle, and what isn't), `apps/web/README.md`, and `harvest/README.md`
   (the screens waiting for their packets). The map of the whole workspace is uma-platform's `docs/ecosystem/README.md`.

## Hard rules

- **Original-game content never goes in git.**
  - Master data comes from uma-platform's private release, test fixtures from `@luismlorenzana/uma-data/testing`, and
    stories from `gs://uma-quest-content` or the ignored `content/`.
  - Screenshots showing original art stay local.
  - `scripts/check-private-content.test.mjs` runs in CI.
- **Don't push to `main`.** Work on `feat/<issue>-<slug>`, `fix/…` or `docs/…` and open a pull request. CI must pass.
  This repo is public, so no canon or story text, names or art goes in a commit, an issue or a pull request. Check
  locally first, and watch one run.
- **Owner-authorized agent delivery:** use `gh` only for GitHub. After CI passes, merge the pull request and publish any
  needed uma-art release; no further owner approval is needed. Never bypass repository protection. Use worktrees outside
  `~/workspace`, and remove them after merging, preserving unfinished work.
- **Don't touch production infrastructure** unless your task says so: `.github/workflows/`, `infra/` and `firebase.json`.
  Never run `infra/bootstrap.sh`: it makes cloud pieces and changes grants, so it waits for the owner's word. GCP project
  `uma-rpg` also runs other apps: never touch their pieces.
- **Never import from uma-rpg, uma-racer or uma-farm.**
- **No server ever writes into a save.**
- **A shared library's version is uma-engine's list's.** `scripts/versions.test.mjs` fails when one drifts: raise it in
  uma-platform first.
- **Write it in the doc it changes:** a rule change updates its spec page in the same commit. A packet's issue closes
  with the pull request that finishes it. There's no decision log: the commit says what changed and why.

## Commands

Node 22, at 22.18 or later, and pnpm 10. On a newer Node, let pnpm bring 22 a command at a time:
`pnpm --config.use-node-version=22.24.0 run test`. The `@luismlorenzana/*` packages come from GitHub Packages, so export
`NODE_AUTH_TOKEN=$(gh auth token)` before installing.

| Command | What |
|---|---|
| `pnpm install` | Install the workspace |
| `pnpm lint` | Type-check every package |
| `pnpm test` | The script checks (size, private content, shared versions, hosting site, icons, the title's picture), then every package's Vitest |
| `pnpm build` | Build the app, check its first load against the budget, then play it in a real Chrome: every screen at each size, and the first ten minutes from the title |
| `pnpm dev` | The app on http://127.0.0.1:5184, and its API on 8091. `pnpm --filter web dev` is the app alone, which plays offline |
| `node docs/build.mjs` | Build the desktop pages in `docs/` from their Markdown. `node docs/rpg/build.mjs` does the battle's |

`harvest/` isn't part of any of them.

## Conventions

- TypeScript strict with `noUncheckedIndexedAccess`; Vitest next to the code; no network in tests.
- **Landscape throughout, on the turned stage:** the scene draws in landscape and turns itself when the phone is in
  portrait. Targets are 44 pt, with safe areas and `h-dvh`.
- **Main JS ≤ 180 KB gzip.** three.js and every scene load on demand. `scripts/check-size.mjs` checks it, with the chunk map
  `scripts/chunk-modules.mjs` writes.
- **Player-facing text is short:** labels, counts, buttons and plain empty states. Explanations go behind a help button.
- Conventional Commits; the body explains why.
