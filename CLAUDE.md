# uma-quest — working notes for Claude

## Where the game stands (26 December 2026)

- **Live since M1's stop, and restarting.** https://uma-quest.web.app has served the new game since M1's stop on 26 December 2026
  (`live-2026-12-26-1`), from the title to a won fight. It changes only at a milestone's stop, through `live.yml`.
  The old game's API and save database are deleted, and so are its saves. Nothing old is supported.
- **The new game is built from the packets:** [this repo's issues](https://github.com/luismlorenzana/uma-quest/issues),
  in the waves [uma-platform's roadmap](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md)
  gives. [The dispatch guide](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/dispatch.md) says
  how a session sets up and claims one. **Start with your issue.** New work is a new issue here, with a wave, a track, a
  game and a size label.
- **It has begun:** `apps/web` opens on its own title, on the shell all three games share, and `apps/api` is its server. Both
  came from uma-platform's game skeleton. Neither is deployed yet: that's
  [uma-platform #288](https://github.com/luismlorenzana/uma-platform/issues/288).
- **The spec is the canon and [docs/](docs/README.md):** `docs/rpg/definition.md` is the battle, and `docs/look.md` the look
  and the words. Each packet names the canon pages it builds from and the spec page it writes. Where they differ, the canon
  wins, and the owner decides what the canon says.
- **The game is built whole and content lands into it as data:** story packs from the books, enemies and traveler art
  as they're published, each slot on a stand-in until then. The story sessions own the story entirely.
- **The old game is gone from this repo.** What implements the spec was kept: the rules in `packages/rules`, tested in CI, and
  the road's screens in `harvest/`, which isn't built. The packet that takes a piece moves it, checks it against
  the spec and the canon, and deletes its folder. `harvest/` is empty by launch.

## Rules

- **There is no decision log.** A rule lives in its spec page, a plan call in its issue, and a change's reasons in its
  commit message. Code and tests cite the spec, never a record id.
- This game stands alone: its own save, rules and economy. It reads master data from uma-platform by stable IDs only,
  and never imports from uma-rpg, uma-racer or uma-farm at runtime.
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
  `@luismlorenzana/uma-stage`, pinned exact. This repo keeps its content. A change to the stage is a "Both apps"
  request to uma-platform, never a fork.
- **Work on a branch and a pull request,** in Conventional Commits style, never a push to `main`. Merge your own once
  CI passes. This repo is public (the owner, 26 December), so no canon or story text, names, places,
  plot or art goes in a commit, an issue or a pull request. Check locally first, and watch one run. When
  Claude reviews a ChatGPT pull request, it sends back only must-fixes (a broken rule, original-game content, a failing
  check, a real bug).
- **Art is split by kind:** **ChatGPT draws only character art,** end to end (Uma sprites and adult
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
  `node tools/canon-viewer/serve.mjs` in uma-platform, then http://127.0.0.1:4328. If `../uma-canon` is missing or
  stale, `node tools/canon-viewer/sync.mjs pull` in uma-platform brings it from its bucket. Signed in anywhere:
  https://uma-platform.web.app/canon.
- The books live in the story home, the private sibling folder `../uma-story` (not git), kept in
  `gs://uma-platform-content/uma-story/`: never committed here. This game's book has its own session (Uma Quest Story).
  `node tools/story-viewer/sync.mjs pull` in uma-platform brings it (before work), `push` sends a change (after). Read it
  in the story viewer, `node tools/story-viewer/serve.mjs` in uma-platform, then http://127.0.0.1:4329/#/books/quest, or
  signed in anywhere at https://uma-platform.web.app/story.
- Locally, `content/story-authoring/` links to this game's book, `../uma-story/books/quest/`. It holds `README.md` and
  `BOOK.json` (every path), `CANON.md` (where the canon is and how to read it) and the book. The game never reads the
  home at run time: the new game plays the checked packs uma-platform's content packs build from the book and the
  golden stories ([uma-platform #276](https://github.com/luismlorenzana/uma-platform/issues/276)).
- Read Quest's own canon before working on a story-facing system (combat, calendar, dates, romance, roster labels).
  Cite a canon page by its path, such as `games/quest/power.md`; never copy canon or story text into this repo.
- **Code sessions never edit the canon or a book.** A canon question goes to the owner; a book's change goes to its
  story session.
- The map of every repo, path, session and release route is uma-platform's `docs/ecosystem`: locally,
  `../uma-platform/docs/ecosystem/README.md`.

## Autonomy: what you do without asking

The owner gave every session full autonomy to commit, publish and deploy (2026-11-08). Do the work end to end:
- **Branch, pull request, CI, merge** (Conventional Commits; `git status` first). Watch one CI run at a time with
  `gh pr checks <n> --watch`, and fix forward on the branch if it fails. A merge to `main` runs the check and deploys nothing:
  production changes only at a milestone's stop.
- **Claim, then close:** claim a packet on its issue before you start, as the dispatch guide says, and close it with the
  pull request that finishes it.
- **Merge your own pull requests,** and review ChatGPT's with must-fixes only. Take a ChatGPT code packet that blocks you.
- **Read the cloud freely** with the scoped gcloud (logs, describes). Never run `infra/bootstrap.sh`: it makes
  cloud pieces and changes grants, so it waits for the owner's word. A packet that needs a cloud piece lists it.
- **Sibling repos** sit beside this one in the workspace: the other seven Uma folders (see Where a session may read).
  Read them freely. Change one only for a step a packet names (for example a "Both apps" request to uma-platform),
  following that repo's CLAUDE.md. If this session can't reach it, say in one line which session should take it.

**Ask in one line, then do it yourself:**
- creating or deleting cloud resources, or changing IAM, beyond what a packet already lists, with a free-tier cost
  table;
- making anything public: a repo, a bucket, a URL to private data.

**Never:** change the active gcloud account, type credentials into a sign-in page, commit original-game content, or
touch the dormant uma-rpg, uma-racer and uma-puzzle.

## How the owner works

- **No open questions:** decide with a recommendation when a sensible default exists, and write the call where it
  belongs (its spec page, the roadmap or the issue). A canon question is the owner's: ask it, and build to the answer.
- **Plain answers:** answer the literal question first. Prefer the smallest fix over a redesign, and use a task table
  when work spreads.
- **Scope:** build the owner's spec literally, with no inherited filters. Deferred topics are discussion only.
- **The owner runs nothing:** never hand them a command. Their steps are only what needs their hands: a
  review, a play of the live game, or a console entry with no API. Ask for one in one line, with the link.
- **The owner tests only the live production games** (the owner, 26 December): never ask for a phone check, a preview
  or staging. What a session can't check goes under "Not checked" in its report.
- **Reviews and status messages:**
  - list every HTML page and doc as a clickable link;
  - present every call (its issue and one line), not highlights.
- **Docs:** clear, visual, full depth, each with a desktop HTML page.
- **Lean assets:** features first, and the cheapest art that looks fine; no heavy pipelines.
- **Cloud cost up front:** a free-tier cost table whenever a cloud resource is added.
- **Saves** (the new game's, from uma-platform's save packet,
  [#275](https://github.com/luismlorenzana/uma-platform/issues/275)):
  - never write into a save from a server;
  - never move a save's sync time by hand;
  - a stale server date means stop and ask.

  These come from uma-rpg's 2026-10-30 incident, where a hand grant wiped unsynced progress.

## Building and running

`AGENTS.md` has the commands (`NODE_AUTH_TOKEN=$(gh auth token) pnpm install`, then `pnpm lint`, `pnpm test`,
`pnpm build`). `.claude/launch.json` starts the app (`web`, http://127.0.0.1:5184) and its API (`api`, port 8091). Look at a
screen at 844×390, and at the largest text too. The preview pane can't screenshot WebGL: check scenes through `?debug` hooks, stepping frames by hand in a hidden pane, and put the real look on a phone under
"Not checked".

## The cloud

[infra/README.md](infra/README.md) lists what this game has in GCP project `uma-rpg`: the Firebase Hosting site `uma-quest`, serving
the game; the deploy and runtime accounts; the empty image repository `quest`; and the private bucket
`uma-quest-content`. `live.yml` is the only deploy, run at a milestone's stop on the owner's yes; there's no staging and
no preview.

**Never change the active gcloud account.** Scope commands with
`CLOUDSDK_ACTIVE_CONFIG_NAME=default CLOUDSDK_CORE_PROJECT=uma-rpg`, and never run `gcloud config set`. Never touch
another app's pieces in that project, or `art-private/` in any bucket. Never type credentials into sign-in pages.
