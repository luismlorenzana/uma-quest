# uma-quest

A personal, never-distributed HD-2D travelers RPG inspired by *Umamusume: Pretty Derby*, played on the owner's iPhone as
a Home Screen web app, in landscape. It has:
- 100 travelers, one for each selected outfit, sharing 65 five-chapter stories;
- 25 towns and 50 dungeons on one world map;
- one climb from level 1 to 50.

**Status (2026-11-08):** the workspace and the cloud are live at https://uma-quest.web.app (Q1, Q2). The current
initiative is [the first slice](docs/design/first-slice.md); Q14, the hello app, is next.

## Layout

| Path | What |
|---|---|
| `apps/web` | `@quest/web`: Vite, React 19 and uma-kit's theme. A placeholder page until Q14 |
| `apps/api` | `@quest/api`: NestJS 11 behind uma-server's owner guard: `/api/health`, `/api/save` and `/api/farm-check` |
| `packages/domain` | `@quest/domain`: the game's rules, pure, no I/O |
| `scripts/` | The 180 KB size check and the private-content guard, each with tests |
| `.github/workflows/deploy.yml` | Verify on every push and pull request; the deploy job comes with Q2 |

## Where things are

| Path | What |
|---|---|
| [docs/handoff/README.md](docs/handoff/README.md) | **Start here:** the current phase, its packets and the owner's steps |
| [docs/design/first-slice.md](docs/design/first-slice.md) | **The current initiative:** the first slice's requirements and planned tasks, SL1–SL17 ([page](docs/design/previews/first-slice.html)) |
| [docs/design/plan.md](docs/design/plan.md) | The plan: Phases 0–7, the calls NG1–NG18 and DN1–DN28 ([page](docs/design/previews/plan.html)) |
| [docs/design/campaign.md](docs/design/campaign.md) | The campaign: travelers, stories, the world, waves; CM1–CM36 ([page](docs/design/previews/campaign.html)) |
| [docs/decisions.md](docs/decisions.md) | The decision log, from D1 |
| [docs/technical/infrastructure.md](docs/technical/infrastructure.md) | Every cloud value (planned until Q2) |
| [docs/game/](docs/game/README.md) | The manual of the game as built, from Q14 |
| [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md) | How to work here |

## The other Uma repos

- **uma-platform:** the cross-game plan (`docs/architecture.md`, `roadmap.md`, `decisions.md`), master data, and the
  shared packages uma-data, uma-kit, uma-work, uma-server and uma-art.
- **uma-rpg:** the live party RPG. Its GCP project hosts uma-quest's cloud, and its
  [cloud plan](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/cloud/plan.md) sets up all three apps.
  The sprite spec and H168 live there until Q3.
- **uma-farm:** the farm, which sends uma-quest its consumables as one-way parcels.
