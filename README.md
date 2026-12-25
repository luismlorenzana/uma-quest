# uma-quest

A personal, never-distributed HD-2D travelers RPG played on the owner's iPhone as
a Home Screen web app, in landscape. Live at https://uma-quest.web.app (owner sign-in only).

**Where it stands:** band 1 is built and every system works (travel, towns, ten dungeons, fights, growth, parties,
classes, the shop and the smith, the synced save); foes and the story are still stand-ins. What comes next is
[its issues](https://github.com/luismlorenzana/uma-quest/issues), in the order [uma-platform's roadmap](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md) gives.

## Docs

| Doc | What |
|---|---|
| [Issues](https://github.com/luismlorenzana/uma-quest/issues) | **Start here:** what's being built now, in the order [uma-platform's roadmap](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md) gives |
| [docs/game.md](docs/game.md) ([page](docs/game.html)) | The game as built: every rule, written from the code |
| [docs/technical/](docs/technical/) | How it's built: architecture and the save, the stage, the world, sprites, fights, dungeon generation, the story runner, the art pack, infrastructure |
| [docs/design/](docs/design/) | Live design notes: the enemy art review, the retired Story Sandbox's design, the story cast |
| [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md) | How to work here |

## Layout

| Path | What |
|---|---|
| `apps/web` | `@quest/web`: Vite, React 19, uma-kit and uma-stage; every screen of the game |
| `apps/api` | `@quest/api`: NestJS 11 behind uma-server's owner guard: health, the save, measurements, master data and the private content pack |
| `packages/domain` | `@quest/domain`: the game's rules, pure, no I/O; `@quest/domain/fight` for the fight engine and everything that reads it |
| `tools/story-delivery` | The story release: stage, inspect, promote and roll back an edition built from the book (`pnpm stories:stage-elarion`) |
| `tools/traveler-keys` | Packs, checks and publishes the approved adult traveler art (private) |
| `scripts/` | The 180 KB size check, the private-content guard, the hosting-site check and the icon maker, each with tests |
| `infra/bootstrap.sh`, `firebase.json`, `.github/workflows/deploy.yml` | The cloud's setup and the deploy on every push to `main` |

## The other Uma repos

- **uma-platform:** the cross-game plan, master data, and the shared packages uma-data, uma-kit, uma-work, uma-server,
  uma-art and uma-stage.
- **uma-rpg:** the frozen party RPG whose GCP project hosts uma-quest's cloud, and whose fight engine uma-quest copied.
- **uma-farm:** the farm, which will send uma-quest its consumables as one-way parcels.

## Reading the story

The book lives in the story home, the private sibling folder `uma-story`. In the sibling uma-platform checkout,
`node tools/story-viewer/sync.mjs pull` brings it and `node tools/story-viewer/serve.mjs` opens the story viewer at
http://127.0.0.1:4329. Signed in, the same viewer is at https://uma-platform.web.app/story. Verdicts live in the home.
