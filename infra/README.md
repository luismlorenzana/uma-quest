# Uma Quest's cloud

## The short answer

- **Today the site serves a placeholder, and no API is running.** The old API and its database were deleted on 25 December
  2026 ([uma-platform #267](https://github.com/luismlorenzana/uma-platform/issues/267)).
- **The new API is written, and not deployed.** The scripts here make its cloud pieces, on the owner's word. They wait for the
  deploys ([uma-platform #288](https://github.com/luismlorenzana/uma-platform/issues/288)).
- **One person playing costs nothing, or cents** ([the table](#what-the-new-api-costs)).

## What's there now

In the shared Google Cloud project `uma-rpg`, listed on 26 December 2026.

| Piece | Value |
|---|---|
| **Site** | https://uma-quest.web.app, Hosting site `uma-quest`. It serves [the placeholder](../apps/placeholder/README.md) |
| **Firebase web app** | *Uma Quest web*. Its public config is `apps/web/.env.production` |
| **Deployer** | `quest-deploy`: Hosting admin, writes to the `quest` images. Hosting admin covers the whole project, so every deploy names its site and `scripts/check-hosting-site.mjs` checks it |
| **Deploy sign-in** | Provider `uma-quest` in the pool `github-actions`, for this repo's `main` only |
| **Runtime account** | `quest-api-runtime`: reads master data and `gs://uma-quest-content`. The new API reuses it |
| **Images** | Artifact Registry `quest`, empty, keeps the last 3 |
| **Private content** | `gs://uma-quest-content`: private, versioned, `us-central1` |
| **Repository variables** | `GCP_PROJECT_ID`, `HOSTING_SITE`, `WIF_PROVIDER`, `DEPLOY_SA` and `DEPLOY_ENABLED` run the deploy. `CONTENT_BUCKET`, `MASTER_BUCKET` and `ALLOWED_EMAIL` wait for the new API |

**Left over, and harmless:** the variables `FIRESTORE_DATABASE` and `FARM_API_URL`, and the runtime account's grant on the deleted
database (`quest-database-only`). They can go when the new API is deployed.

**Shared with the other games:** Google sign-in and the one allowed email, the `github-actions` pool, the $5 budget alert, and
read-only access to `gs://uma-platform-master-data`.

## What the new API adds

The scripts are the same files in all three games. They take the game's name from [game.env](../apps/api/game.env), and label
every piece `game=quest`.

| Piece | Name | Notes |
|---|---|---|
| **API** | Cloud Run `quest-api` and `quest-api-dev`, in `us-central1` | One for each channel, `prod` and `dev`. Nothing runs while nobody plays, and never more than one instance |
| **Content** | `gs://uma-quest-content`, there already | The API reads `release/<channel>/` and nothing else. The runtime account's wider grant on this bucket goes when `bootstrap.sh` first runs |
| **Saves** | `gs://uma-quest-saves` | `saves/<channel>/<account>.json.gz`. Every older copy is kept |

| Script | What it does | Who runs it |
|---|---|---|
| [bootstrap.sh](bootstrap.sh) | Makes what's missing. It deletes nothing | Nobody, until the owner says so: it creates cloud pieces and changes grants |
| [deploy-api.sh](deploy-api.sh) | Puts an image on one channel, then checks that the right build answers and that strangers get a 401 | The deploy workflow, once it's here. `prod` is the launch workflow's alone |

Cloud Run's settings are in one place, [names.sh](names.sh).

**The workflows wait for the same packet.** [deploy.yml](../.github/workflows/deploy.yml) runs the types, the tests, the build and
the first load's budget on every pull request already. So the skeleton's `check.yml` isn't here yet: the two together would spend
this private repo's CI minutes twice. `firebase.json` still serves only the placeholder.

## What the new API costs

One person playing stays inside the free tier, which the whole project shares.

| Piece | Free each month | What this game uses |
|---|---|---|
| Cloud Run | 2 million requests, 180,000 CPU-seconds, 360,000 GB-seconds | A few thousand short requests |
| Cloud Storage | 5 GB in a US region, 5,000 writes, 50,000 reads | A save is about 100 KB zipped, so 1,000 kept copies are about 0.1 GB. Past the free 5 GB, a GB is about $0.02 a month |
| Artifact Registry | 0.5 GB | Three images of about 0.1 GB compressed. Past the free 0.5 GB, a GB is $0.10 a month |

## Rules

- **Never change the active gcloud account.** Scope every command:
  `CLOUDSDK_ACTIVE_CONFIG_NAME=default CLOUDSDK_CORE_PROJECT=uma-rpg gcloud …`, and never `gcloud config set`.
- **Never touch another app's pieces** in this project, or `art-private/` in any bucket.
- **Never run `bootstrap.sh`.** It makes cloud pieces and changes grants, so it waits for the owner's word.
