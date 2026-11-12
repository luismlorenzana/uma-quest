# Infrastructure

> **Status: live since 2026-11-08 (Q2, D7).** Every value below exists and was checked. The plan for all three
> apps in the project is uma-rpg's
> [cloud plan](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/cloud/plan.md) (IN1–IN26).

## The shared project

uma-quest lives in GCP project **`uma-rpg`** (number 727687479415, billing account `0101E5-D99B49-A8B713`), beside
uma-rpg and uma-farm, all live. Each app has its own pieces, and none can reach another's (IN2, IN5, IN6). Four
things are shared (IN3):
- Firebase Auth: Google sign-in and the one allowed email;
- the `github-actions` Workload Identity pool;
- the $5 budget alert (emails at $1 and $5);
- read-only access to uma-platform's `gs://uma-platform-master-data`.

**Never change the active gcloud account.** Scope every command:

```bash
CLOUDSDK_ACTIVE_CONFIG_NAME=default CLOUDSDK_CORE_PROJECT=uma-rpg gcloud run services describe quest-api --region=us-central1
```

Never run `gcloud config set …`, and never touch uma-rpg's or uma-farm's pieces: `(default)`, `farm`, `rpg-*`, `farm-*`,
`github-deployer`, `farm-deploy`, and the `uma-rpg` and `uma-farm` sites.

## uma-quest's pieces (live, 2026-11-08)

| Piece | Value |
|---|---|
| Repo | `luismlorenzana/uma-quest`, **private** (the owner, 2026-11-08; D6) |
| Site | `https://uma-quest.web.app`, Hosting site `uma-quest` (`uma-quest-lm` if taken), 20 versions kept |
| Firebase web app | Uma Quest web (`1:727687479415:web:42b7ad0b8f62dc11684672`); its public config is in `apps/web/.env.production`, auth domain `uma-quest.web.app` (Q14) |
| API URL | `https://quest-api-dadzqf3ula-uc.a.run.app` (also the parcel ping's audience on the farm side) |
| API | Cloud Run `quest-api`, `us-central1`, min 0, max 1, 512 MiB, 1 CPU, public at the edge, owner guard on every route but `/api/health` |
| Runtime account | `quest-api-runtime`: `datastore.user` only on `projects/uma-rpg/databases/quest`; reader of the master bucket and of `gs://uma-quest-content` |
| Database | Firestore `quest`, Native, `us-central1`, delete protection and point-in-time recovery on: `saves/{uid}` (`{ revision, save, storedAt }`, the save as JSON text), `saveRescues/{uid}`, `saveBackups/{uid}-v{n}` (Q14) |
| Images | Artifact Registry `quest`, keeping the last 3 |
| Deployer | `quest-deploy`: writer on `quest` images, admin of `quest-api`, user of `quest-api-runtime`, Hosting admin (project-wide, so the workflow names its site and CI checks it, IN7) |
| Deploy sign-in | Provider `uma-quest` in pool `github-actions`, `main` of `luismlorenzana/uma-quest` only |
| Private content | `gs://uma-quest-content`, `us-central1`, uniform access, public access prevented (enforced), versioned: the adult travelers' key pack under `traveler-keys/` (Q45, D45; 6.6 MB at its first publish), served to the owner at `/api/content/traveler-keys/…`; the stories when they ship. uma-platform's `platform-api-runtime` reads `traveler-keys/` only, under an IAM condition, for its Character Art (uma-platform AP11, P127) |
| Parcels | Receiver: `FARM_API_URL`; `quest-api-runtime` is on `farm-api`'s `POST_CALLERS` (IN18) |
| Label | `app=quest` |
| Local | API on 8091, web on 5184 (uma-rpg uses 8081 and 5174, uma-farm 8101 and 5194) |

**Repository variables (Q2):** `GCP_PROJECT_ID=uma-rpg`, `WIF_PROVIDER`, `DEPLOY_SA`, `ALLOWED_EMAIL`, `MASTER_BUCKET`,
`FIRESTORE_DATABASE=quest`, `HOSTING_SITE=uma-quest`, `CONTENT_BUCKET`, `FARM_API_URL`, `DEPLOY_ENABLED`.

## Where the static resources live

There is no single bucket of art. Each kind lives where its rules put it; all but uma-art are private, and none is public.

| What | Where | Open it |
|---|---|---|
| **Original art and master data** (portraits, busts, chibi sprite sets, game data) | uma-platform's private release, `gs://uma-platform-master-data/` (`files/`, `manifests/`, `channels/`); uma-quest reads it through `/api/master/…` | [Cloud console: uma-platform-master-data](https://console.cloud.google.com/storage/browser/uma-platform-master-data) |
| **Adult battle source art** (the owner-approved sets) | `gs://uma-platform-master-data/source-art/adult-travelers/batch-1/` (wave 1: Q44's pilot, Q46's batch 1 and the owner's reference renders; Q52) and `…/batch-2/` (wave 2, ChatGPT's Q46); each an archive with its inventory, manifest and `latest` channel | same bucket, `source-art/` |
| **See it all** | The Uma Platform app's **Character Art** (uma-platform CA1; the game's Home button and `/album` open it, Q56): every Uma's master data art and the adult travelers' keys, faces and stills, laid out by the owner's ranking | [Character Art](https://uma-platform.web.app/art) |
| **The adult key pack the game plays** | `gs://uma-quest-content/traveler-keys/` (`index.json`, `sets/`, `pages/`), built from the approved sets (Q45) | [Cloud console: uma-quest-content](https://console.cloud.google.com/storage/browser/uma-quest-content) |
| **Original kits** (forest, Warrior town, held weapons; uma-art) | Bundled in the site from the `@luismlorenzana/uma-art` package, uma-platform's GitHub release | the site's `/assets/` |
| **uma-rpg's private content** | `gs://uma-rpg-content` (not uma-quest's; never touched here) | — |

## Isolation, checked 2026-11-08 (IN21)

Policy Troubleshooter (`gcloud policy-troubleshoot iam`) for Cloud Run, images and secrets. It doesn't accept Firestore
database names, so the database cells come from each grant's condition (one `datastore.user` per runtime account, on its
own database) and the troubleshooter's project-level answer, which is only conditional.

| Account | Own pieces | Every other app's |
|---|---|---|
| `quest-api-runtime` | `quest` database (`resource.name == "projects/uma-rpg/databases/quest"`); reads `gs://uma-quest-content` and master data | No grant on `(default)` or `farm`; no secret; not on `gs://uma-rpg-content` |
| `quest-deploy` | Deploys `quest-api`, pushes to `quest`: granted | `rpg-api`, `farm-api`, `rpg`, `farm`: refused |
| `github-deployer`, `farm-deploy` | — | `quest-api` and `quest`: refused |

All three APIs are public at the edge (`allUsers` invoker), and each guards its routes itself.

## Re-run and rollback

- **Re-run:** `CLOUDSDK_ACTIVE_CONFIG_NAME=default bash infra/bootstrap.sh` describes each piece before creating it and
  re-applies the grants as they are, then prints the repository variables. It changes nothing on a second run.
- **Rollback,** in this order: delete the provider; then the
  service, the deployer and the runtime account, and the stories bucket once it is empty. The
  database keeps its delete protection, so removing it is a separate, deliberate step.

## What it costs

uma-quest's share of the cloud plan's bill: the `quest` database and its recovery, a few cents a month (Google's free
Firestore quota covers only `(default)`). The site, `quest-api`, the images and the content bucket stay inside the free
tiers they share with uma-rpg and uma-farm.

| Added by Q45 (D45) | Size | Free tier | Cost |
|---|---|---|---|
| The key pack in `gs://uma-quest-content` (no new resource) | 6.6 MB stored | 5 GB-months of Standard storage in `us-central1` | $0 |
| Reading it: quest-api downloads each file once a device, then the phone keeps it | ~3 MB a party, once | 5,000 Class A and 50,000 Class B operations a month; egress to Cloud Run in-region free | $0 |
| Wave 1's source art in `gs://uma-platform-master-data` (Q52, D46; no new resource) | 0.85 GB, once | 5 GB-months across the account's `us-central1` buckets (all three about 1.8 GB with it) | $0 |

## Production saves (live since Q14)

Save v1 syncs through `GET`/`PUT /api/save` into `saves/{uid}` ([the manual](../game/architecture.md#the-save)). The
document's `storedAt` is the server's write time; the save's own `account.updatedAt` is the device's and is never
touched here. uma-rpg's rules, from its 2026-10-30 incident, where a hand grant wiped unsynced progress:
- never move `save.account.updatedAt`;
- no server ever writes into a save;
- a stale server date means stop and ask the owner.
