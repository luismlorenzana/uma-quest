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
| Private stories | `gs://uma-quest-content`, `us-central1`, uniform access, public access prevented, versioned |
| Parcels | Receiver: `FARM_API_URL`; `quest-api-runtime` is on `farm-api`'s `POST_CALLERS` (IN18) |
| Label | `app=quest` |
| Local | API on 8091, web on 5184 (uma-rpg uses 8081 and 5174, uma-farm 8101 and 5194) |

**Repository variables (Q2):** `GCP_PROJECT_ID=uma-rpg`, `WIF_PROVIDER`, `DEPLOY_SA`, `ALLOWED_EMAIL`, `MASTER_BUCKET`,
`FIRESTORE_DATABASE=quest`, `HOSTING_SITE=uma-quest`, `CONTENT_BUCKET`, `FARM_API_URL`, `DEPLOY_ENABLED`.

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
Firestore quota covers only `(default)`). The site, `quest-api`, the images and the stories bucket stay inside the free
tiers they share with uma-rpg and uma-farm.

## Production saves (live since Q14)

Save v1 syncs through `GET`/`PUT /api/save` into `saves/{uid}` ([the manual](../game/architecture.md#the-save)). The
document's `storedAt` is the server's write time; the save's own `account.updatedAt` is the device's and is never
touched here. uma-rpg's rules, from its 2026-10-30 incident, where a hand grant wiped unsynced progress:
- never move `save.account.updatedAt`;
- no server ever writes into a save;
- a stale server date means stop and ask the owner.
