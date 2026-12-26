# Uma Quest's cloud

## The short answer

- **The game goes live by hand,** at each milestone's stop and on the owner's yes, with [live.yml](../.github/workflows/live.yml). A
  merge to `main` deploys nothing.
- **It goes up without an API first.** The site alone needs nothing new in the cloud: the game plays its invented opening, and saves on
  the device. Until the first time, the site keeps [the placeholder](../apps/placeholder/README.md).
- **The API, staging and previews are written, and wait.** They need cloud pieces, so they need the owner's word
  ([uma-platform #288](https://github.com/luismlorenzana/uma-platform/issues/288)).
- **One person playing costs nothing, or cents** ([the table](#what-the-new-api-costs)).

## Going live

```bash
gh workflow run live.yml -R luismlorenzana/uma-quest -f what=M1 -f owners_yes="what the owner said, 2026-12-26"
```

| Step | What happens |
|---|---|
| **1** | It reads what it's for (`M1`, `launch` or `fix`) and the owner's yes, in their words and with its day. Without them it stops |
| **2** | It checks `main` in full: types, words, tests, the build, the first load, every screen, and the game played from its title to a won fight |
| **3** | With `API_ENABLED` set to `true` in the repository's variables, the API goes up. Without it this step is left out, and everything under `/api` answers 404, which the game takes as being offline |
| **4** | The build it checked goes on the site, and the site has to answer with it |
| **5** | It's tagged `live-<day>-<n>`, with notes from the pull requests since the last time |

**To go back,** run it again with `-f back_to=live-<day>-<n>`: that build goes live, and nothing's tagged. The first time, there's no
tag to go back to. Firebase's console keeps the site's earlier versions, the placeholder among them.

| When | Where it goes | Now |
|---|---|---|
| **A pull request** | [check.yml](../.github/workflows/check.yml) checks it, then puts it on an address of its own for a week | Only checked, until `STAGING_ENABLED` is `true` |
| **A merge to `main`** | The `staging` address, on the `dev` API and pack | Nothing runs, until `STAGING_ENABLED` is `true` |
| **A milestone's stop, and launch** | The live site | `live.yml`, the site alone |

**Two things in `check.yml` are Quest's own,** because this repo is private and its CI minutes are a monthly allowance. A merge to
`main` isn't checked a second time while there's no staging to put it on: its pull request was, and `live.yml` checks everything
again. Nor is one that only changes docs.

## What's there now

In the shared Google Cloud project `uma-rpg`, listed on 26 December 2026.

| Piece | Value |
|---|---|
| **Site** | https://uma-quest.web.app, Hosting site `uma-quest` |
| **Firebase web app** | *Uma Quest web*. Its public config is `apps/web/.env.production` |
| **Deployer** | `quest-deploy`: Hosting admin, writes to the `quest` images. Hosting admin covers the whole project, so every deploy names its site and `scripts/hosting-site.test.mjs` checks it |
| **Deploy sign-in** | Provider `uma-quest` in the pool `github-actions`, for this repo's `main` only |
| **Runtime account** | `quest-api-runtime`: reads master data and `gs://uma-quest-content`. The new API reuses it |
| **Images** | Artifact Registry `quest`, empty, keeps the last 3 |
| **Private content** | `gs://uma-quest-content`: private, versioned, `us-central1` |
| **Repository variables** | `WIF_PROVIDER` and `DEPLOY_SA` are the way in for going live. `ALLOWED_EMAIL` waits for the new API |

**Left over, and harmless:** the variables `GCP_PROJECT_ID`, `HOSTING_SITE`, `DEPLOY_ENABLED`, `CONTENT_BUCKET`, `MASTER_BUCKET`,
`FIRESTORE_DATABASE` and `FARM_API_URL`, which no workflow reads now, and the runtime account's grant on the deleted database
(`quest-database-only`).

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
| **Previewer** | `quest-preview` | Puts a pull request on an address of its own. It has Hosting and nothing else |

| Script | What it does | Who runs it |
|---|---|---|
| [bootstrap.sh](bootstrap.sh) | Makes what's missing in the table above. It deletes nothing | Nobody, until the owner says so: it creates cloud pieces and changes grants |
| [site.sh](site.sh) | Makes what's around the site: the web app's sign-in, and GitHub's two ways in, `main`'s for the deployer and pull requests' for the previewer. What's there is left as it is | Nobody, until the owner says so, and after `bootstrap.sh` |
| [push-image.sh](push-image.sh) | Builds the API's image and pushes it | The workflows |
| [deploy-api.sh](deploy-api.sh) | Puts an image on one channel, then checks that the right build answers and that strangers get a 401 | The workflows. `prod` is `live.yml`'s alone |
| [deploy-web.sh](deploy-web.sh) | Puts the built game on a preview, on staging or live, then checks what answers | The workflows. `live` is `live.yml`'s alone |

Cloud Run's settings are in one place, [names.sh](names.sh).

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
- **Never run `bootstrap.sh` or `site.sh`.** They make cloud pieces and change grants, so they wait for the owner's word.
- **Never run `live.yml` without the owner's yes.** It's the only way to production.
