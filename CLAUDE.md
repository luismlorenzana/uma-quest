# uma-quest — working notes for Claude

- Before working here, read the cross-game plan in the sibling repo: `../uma-platform/docs/architecture.md`,
  `docs/ecosystem/roadmap.md` and `docs/decisions.md` (also on GitHub at `luismlorenzana/uma-platform`).
- **The game is built whole and content lands into it as data** (the plan's principle): story packs from the story
  session, enemies and traveler art as they're published, each slot on a placeholder until then. The story session owns
  the story entirely; the game only says which files it reads ([story](docs/technical/story.md)).
- **Two docs and the issues say what this game is and where it's going:**
  - [docs/game.md](docs/game.md): every rule the game plays by today, written from the code. A rule change updates it in
    the same commit.
  - [The issues](https://github.com/luismlorenzana/uma-quest/issues): what's being built now, in the order [uma-platform's roadmap](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md) gives. Start here.
  - [docs/technical/](docs/technical/): how it's built (architecture, stage, world, sprites, fights, dungeons, story,
    album, infrastructure).
- **Tasks are GitHub issues.** A packet still being worked is quoted in its issue. New work is a new issue here, with a
  track, a game and a size label.
- **There is no decision log.** A rule lives in game.md, a plan call in its issue, and a change's reasons in its commit
  message. Old ids in code comments (D, SP, CM, DN, NG, SL, R and finished Q ids) point at retired docs in git
  history: drop them when you touch that code.
- This game stands alone: its own save, rules and economy. It reads master data from uma-platform by stable IDs only,
  and never imports from uma-rpg, uma-racer or uma-farm at runtime.
  - Code taken from uma-rpg (the fight engine) is copied at a recorded commit with its tests.
  - Its consumables will arrive from uma-farm as one-way parcels through its API (the roadmap's accept list).
- Shared changes (master data schema, shared packages, uma-kit's frame and a landscape layout, original art) happen in a
  uma-platform session as a request ([change protocol](https://github.com/luismlorenzana/uma-platform/blob/main/docs/change-protocol.md)),
  never a fork here.
- **Original-game content never goes in git:** no master data, names, Uma art or stories.
  - Stories are private, in `gs://uma-quest-content` and the ignored `content/`.
  - Uma sprites derive from original art, so they are private too: they live in master data's private release, never
    in uma-art or git.
  - Check `git status` before every commit. `scripts/check-private-content.test.mjs` runs in CI.
- **Sprites are uma-platform's:** the format and the pipeline are its `docs/sprites/`, every set is published in master
  data's `outfit-sprites` family, and this game loads them by outfit id.
- **The HD-2D stage is uma-platform's:** the engine, world builder, sprite player and the kit and design formats are
  `@luismlorenzana/uma-stage`, pinned exact (0.3.0). This repo keeps its content: the test room's screen, batch 1, adult
  keys, the dungeon generator and rooms, which kits it loads, and the measurement recorder and queue. A change to the
  stage is a "Both apps" request to uma-platform, never a fork.
- **Claude commits and pushes to `main`** in Conventional Commits style. Delegated agents use a branch and a pull request.
  Claude merges and deploys its own packets unasked; ChatGPT may merge its own. When Claude reviews a ChatGPT pull
  request, it sends back only must-fixes (a broken rule, original-game content, a failing check, a real bug).
- **Art is split by kind (uma-platform P126):** **ChatGPT draws only character art,** end to end (Uma sprites and adult
  keys, enemies, cast portraits), and publishes those releases; it does no other art. **Claude draws the code-drawn pixel
  art** (uma-platform's `scripts/pixel-art`), including town and biome kits, **and builds the art tools** (pipelines,
  exporters, checks, templates), and versions and publishes those uma-art releases in a uma-platform session. A packet
  with both splits into parts, one per worker. The uma-quest packet that first uses the art pins it. If a ChatGPT code
  packet blocks a release, Claude takes it.

## Where a session may read

- **Read only the eight Uma folders,** side by side in the workspace: uma-farm, uma-quest, uma-cyberpunk,
  uma-platform, uma-canon, uma-story, uma-art-authoring and uma-story-authoring. Nothing else in the workspace (the
  dormant uma-rpg, uma-racer and uma-puzzle included) and nothing else on the computer: not the home folder, Desktop,
  Documents, Downloads or another drive. Claude Code's own session files (scratchpad, plans, this project's tool
  results) stay open, and a git worktree of one of the eight counts as that folder.
- **Never read commit history,** in any repo: no `git log`, `git show`, `git blame`, `git reflog`, `git rev-list` or
  `git cat-file`, no old file versions (`git show <rev>:<path>`, `git diff HEAD~3`, `git checkout <ref> -- <path>`),
  nothing under `.git/`, and no GitHub commit lists, on the web or through `gh api`. See current work with
  `git status`, `git diff` and branch names, and a pull request's change with `gh pr diff`.
- **Both are enforced.** `.claude/hooks/guard.mjs` runs before every file, shell and web tool. It refuses a path
  outside the eight folders, a history command, a Ranker folder and an owner-private folder, and `.claude/settings.json`
  denies the history commands as well. A refusal is final: don't reach the same thing another way. If a task truly
  needs something outside, tell the owner. The guard's source and tests are uma-platform's `tools/claude-guard/`, and
  `node tools/claude-guard/install.mjs` there copies it into all eight folders.

## Story canon

- The three Uma games share one creative canon, in the private sibling workspace `../uma-canon` (not a git repo), kept
  by the **Uma Story Canon** session: the shared pages in `pages/`, and this game's own canon in `games/quest/`. Each
  page says how things are now; there's no decision log and no numbered calls. Read it in the canon viewer:
  `node tools/canon-viewer/serve.mjs` in uma-platform, then http://127.0.0.1:4328. If `../uma-canon` is missing or stale, `node tools/canon-viewer/sync.mjs pull` in uma-platform brings it from its
  bucket. Signed in anywhere: https://uma-platform.web.app/canon.
- The books live in the story home, the private sibling folder `../uma-story` (not git), kept in
  `gs://uma-platform-content/uma-story/`: never committed here. This game's book has its own session (Uma Quest Story).
  `node tools/story-viewer/sync.mjs pull` in uma-platform brings it (before work), `push` sends a change (after). Read it
  in the story viewer, `node tools/story-viewer/serve.mjs` in uma-platform, then http://127.0.0.1:4329/#/books/quest, or
  signed in anywhere at https://uma-platform.web.app/story.
- Locally, `content/story-authoring/` links to this game's book, `../uma-story/books/quest/`. It holds `README.md` and
  `BOOK.json` (every path), `CANON.md` (where the canon is and how to read it) and the book. The game never reads the
  home at run time: it plays the releases it compiles from the book and publishes to its own bucket.
- Read Quest's own canon before working on a story-facing system (combat, calendar, dates, romance, roster labels).
  Cite a canon page by its path, such as `games/quest/power.md`; never copy canon or story text into this repo.
- The map of every repo, path, session and release route is uma-platform's `docs/ecosystem`: locally,
  `../uma-platform/docs/ecosystem/README.md`.

## Autonomy: what you do without asking

The owner gave every session full autonomy to commit, publish and deploy (2026-11-08). Do the work end to end:
- **Commit and push to `main`** (Conventional Commits; `git status` first). Every push to `main` checks and deploys
  production at https://uma-quest.web.app. Watch the run with `gh run watch <id> -R luismlorenzana/uma-quest --exit-status`,
  and fix forward if it fails.
- **Write packets ahead:** a milestone's packets before it starts, from the roadmap. Then work them in order. When one is
  done: delete its packet, remove its row from the roadmap, and update game.md (and its page) in the same commit.
- **Merge your own pull requests,** and review ChatGPT's with must-fixes only. Take a ChatGPT code packet that blocks you.
- **Read the cloud freely** with the scoped gcloud (logs, describes, the troubleshooter), and re-run `infra/bootstrap.sh`,
  which changes nothing once in place.
- **Sibling repos** sit beside this one in the workspace: the other seven Uma folders (see Where a session may read).
  Read them freely. Change one
  only for a step a packet names (for example a "Both apps" request to uma-platform), following that repo's CLAUDE.md.
  If this session can't reach it, say in one line which session should take it.

**Ask in one line, then do it yourself:**
- creating or deleting cloud resources, or changing IAM, beyond what a packet already lists, with a free-tier cost
  table;
- making anything public: a repo, a bucket, a URL to private data;
- editing production data by hand, saves above all (see the production-save rules below);
- any change to uma-rpg, which is frozen.

**Never:** change the active gcloud account, type credentials into a sign-in page, or commit original-game content.

## How the owner works

- **No open questions:** decide with a recommendation when a sensible default exists, and write the call where it belongs
  (game.md, the roadmap or the packet).
- **Plain answers:** answer the literal question first. Prefer the smallest fix over a redesign, and use a task table
  when work spreads.
- **Scope:** build the owner's spec literally, with no inherited filters. Deferred topics are discussion only.
- **The owner runs nothing:** never hand them a command. Their steps are only what needs their hands: a phone check, a
  review, a play, or a console entry with no API. Ask for one in one line, with the link.
- **Packets ahead:** keep the roadmap's next milestone written as packets, so a session can always pick up the next one.
- **Reviews and status messages:**
  - list every HTML page and doc as a clickable link;
  - present every call (its id and one line), not highlights.
- **Docs:** clear, visual, full depth, each with a desktop HTML page. game.md has `docs/game.html`; each technical page has one in `docs/technical/previews/`.
- **Lean assets:** features first, and the cheapest art that looks fine; no heavy pipelines.
- **Cloud cost up front:** a free-tier cost table whenever a cloud resource is added.
- **Production saves:**
  - never move `save.account.updatedAt`;
  - never write into a save from a server;
  - a stale server date means stop and ask.

  These come from uma-rpg's 2026-10-30 incident, where a hand grant wiped unsynced progress.

## Building and running

`AGENTS.md` has the commands (`NODE_AUTH_TOKEN=$(gh auth token) pnpm install`, then `pnpm lint`, `pnpm test`,
`pnpm build`). `.claude/launch.json` starts `quest-api` (:8091, auth off) and `quest-web` (:5184, `/api` proxied). To try
the owner guard locally, run the built API with `ALLOWED_EMAIL` set and no `AUTH_MODE`. The preview pane can't screenshot
WebGL: check scenes through the `?debug` hooks (`window.questStage`, `window.questRun`, stepping frames by hand in a
hidden pane), and leave the real look to the owner's phone check.

## Production (live since 2026-11-08)

[docs/technical/infrastructure.md](docs/technical/infrastructure.md) has every value. The cloud lives in GCP project
`uma-rpg`, beside uma-rpg and uma-farm, each app isolated: site https://uma-quest.web.app, Cloud Run `quest-api`, and
Firestore database `quest`. Every push to `main` verifies and deploys; watch it with
`gh run watch <id> -R luismlorenzana/uma-quest --exit-status`.

**Never change the active gcloud account.** Scope commands with
`CLOUDSDK_ACTIVE_CONFIG_NAME=default CLOUDSDK_CORE_PROJECT=uma-rpg`, and never run `gcloud config set`. Never touch
uma-rpg's or uma-farm's pieces in that project. Never type credentials into sign-in pages.
