# uma-quest

A personal, never-distributed HD-2D travelers RPG inspired by *Umamusume: Pretty Derby*, played on the owner's iPhone as
a Home Screen web app, in landscape. Live at https://uma-quest.web.app (owner sign-in only).

**Where it stands:** band 1 is built and every system works (travel, towns, ten dungeons, fights, growth, parties,
classes, the shop and the smith, the synced save); foes and the story are still stand-ins. The
[roadmap](docs/roadmap.md) takes it from this sandbox to a full game.

## Docs

| Doc | What |
|---|---|
| [docs/roadmap.md](docs/roadmap.md) ([page](docs/roadmap.html)) | **Start here:** what "a full game" means, milestones M1–M5 and their work |
| [docs/game.md](docs/game.md) ([page](docs/game.html)) | The game as built: every rule, written from the code |
| [docs/technical/](docs/technical/) | How it's built: architecture and the save, the stage, the world, sprites, fights, dungeon generation, the story runner, the art pack, infrastructure |
| [docs/tasks/](docs/tasks/README.md) | The live packets, one per roadmap item |
| [docs/design/](docs/design/) | Live design notes: the enemy art review, the Story Sandbox, the story cast |
| [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md) | How to work here |

## Layout

| Path | What |
|---|---|
| `apps/web` | `@quest/web`: Vite, React 19, uma-kit and uma-stage; every screen of the game |
| `apps/api` | `@quest/api`: NestJS 11 behind uma-server's owner guard: health, the save, measurements, master data and the private content pack |
| `packages/domain` | `@quest/domain`: the game's rules, pure, no I/O; `@quest/domain/fight` for the fight engine and everything that reads it |
| `tools/story-sandbox` | The local Story Sandbox (`pnpm stories`) for drafting stories, private content |
| `tools/traveler-keys` | Packs, checks and publishes the approved adult traveler art (private) |
| `scripts/` | The 180 KB size check, the private-content guard, the hosting-site check and the icon maker, each with tests |
| `infra/bootstrap.sh`, `firebase.json`, `.github/workflows/deploy.yml` | The cloud's setup and the deploy on every push to `main` |

## The other Uma repos

- **uma-platform:** the cross-game plan, master data, and the shared packages uma-data, uma-kit, uma-work, uma-server,
  uma-art and uma-stage.
- **uma-rpg:** the frozen party RPG whose GCP project hosts uma-quest's cloud, and whose fight engine uma-quest copied.
- **uma-farm:** the farm, which will send uma-quest its consumables as one-way parcels.

## Local Story Sandbox

Run `pnpm start` in the sibling [uma-story-authoring](https://github.com/luismlorenzana/uma-story-authoring) repo.
Choose this game in the Story Sandbox at http://127.0.0.1:4322. Private drafts and verdicts live with the Story authoring checkout.
