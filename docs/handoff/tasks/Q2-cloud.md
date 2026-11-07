# Q2 — The cloud, the pipeline and the parcel ping

**uma-quest · Claude · M · Needs: Q1, uma-rpg's H169 done, uma-farm's F2 for the ping, and the owner's go · Unblocks: Q14**

> **The owner's go comes first.** This packet creates resources in the live `uma-rpg` GCP project, which runs uma-rpg's
> production. Ask in one line ("Q2 creates uma-quest's cloud in the uma-rpg project, a few cents a month: go?") and wait
> for a yes. H169 must be done first, so uma-rpg's own accounts are already narrowed when uma-quest's pieces appear.

## Why

The cloud plan's Steps 3 and 4 for uma-quest: its own database, API, accounts, images, deploy sign-in, site and story
bucket, none of which uma-rpg or uma-farm can reach. The pipeline then deploys Q1's placeholder on every push to
`main`. The parcel ping proves that uma-quest's server can call uma-farm's with its own Google-signed token (IN18).

## Context (read first)

- **The cloud plan:**
  [uma-rpg docs/design/cloud/plan.md](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/cloud/plan.md).
  Use its inventory, Step 3's table, Step 4, the "who can reach what" matrix and the bill. Its calls IN1–IN26 are this
  packet's decisions.
- **The model to copy:** uma-rpg's `infra/github-actions/bootstrap.sh` and `.github/workflows/deploy.yml`. Copy their
  shapes, but **not** the project-wide grants (`--condition=None` on `datastore.user`, and the deployer's `run.admin`
  and `artifactregistry.writer` on the project). H169 replaces those in uma-rpg; uma-quest's grants are narrow from the start.
- **uma-farm's F2** creates `farm-api` with `/api/post/ping` and lists `quest-api-runtime` in its `POST_CALLERS`. Without
  it, do everything else and leave the ping's live check for when F2 lands.

## Decisions made

- Every command runs with `CLOUDSDK_ACTIVE_CONFIG_NAME=default CLOUDSDK_CORE_PROJECT=uma-rpg`. The master-bucket grant
  uses `CLOUDSDK_CORE_PROJECT=uma-platform-lm`. Never `gcloud config set`, and never touch a piece named `rpg-*`,
  `farm-*`, `(default)`, `farm`, `github-deployer` or `uma-rpg`/`uma-farm`.
- `infra/bootstrap.sh` is idempotent (describe before create), prints what it did, and ends by printing the repository
  variables.
- The labels are `app=quest` on everything that takes one.

## Do

### 1. `infra/bootstrap.sh`, in this order

| # | Piece | How |
|---|---|---|
| 1 | Database `quest` | `gcloud firestore databases create --database=quest --location=us-central1 --type=firestore-native --delete-protection --enable-pitr` |
| 2 | Runtime account `quest-api-runtime` | Create it. Grant `roles/datastore.user` on the project with the condition `resource.name == "projects/uma-rpg/databases/quest"`, titled `quest-database-only`. Grant `roles/storage.objectViewer` on `gs://uma-platform-master-data` (in `uma-platform-lm`) and on `gs://uma-quest-content` |
| 3 | Images `quest` | Docker, `us-central1`, the label, and uma-rpg's keep-last-3 cleanup policy |
| 4 | API `quest-api` | `gcloud run deploy quest-api --image=us-docker.pkg.dev/cloudrun/container/hello` with the runtime account, `--min-instances=0 --max-instances=1 --memory=512Mi --cpu=1 --allow-unauthenticated` and the label. Created once, from Google's sample image (IN8); the workflow replaces the image |
| 5 | Deployer `quest-deploy` | Create it, then grant: `artifactregistry.writer` on the `quest` repository; `run.admin` on the `quest-api` service; `iam.serviceAccountUser` on `quest-api-runtime`; and on the project, `firebasehosting.admin`, `serviceusage.serviceUsageConsumer` and `serviceusage.apiKeysViewer`, as `github-deployer` has |
| 6 | Deploy sign-in | Provider `uma-quest` in the existing `github-actions` pool, with uma-rpg's attribute mapping and the condition `assertion.repository == 'luismlorenzana/uma-quest' && assertion.ref == 'refs/heads/main'`. Then `iam.workloadIdentityUser` on `quest-deploy` for that repository's principal set |
| 7 | Site and sign-in | Hosting site `uma-quest` (or `uma-quest-lm` if the name is taken), keeping 20 versions; Firebase web app "Uma Quest web" (its public config goes in `apps/web/.env.production` in Q14); `uma-quest.web.app` **added** to Auth's authorized domains. Read the list first and add to it, never replace it |
| 8 | Stories bucket | `gs://uma-quest-content`, `us-central1`, uniform access, public access prevented, versioning on, the label |
| 9 | The variables | Print `GCP_PROJECT_ID=uma-rpg`, `WIF_PROVIDER`, `DEPLOY_SA`, `ALLOWED_EMAIL` (copied from uma-rpg's variable), `MASTER_BUCKET`, `FIRESTORE_DATABASE=quest`, `HOSTING_SITE`, `CONTENT_BUCKET`, `FARM_API_URL` |

Use the REST APIs (with `gcloud auth print-access-token` under the scoped configuration) for anything gcloud lacks:
the Hosting site, its version limit, the web app and the authorized domains.

### 2. The owner's step: the sign-in entries

In the Cloud console, open APIs & Services → Credentials → "Web client (auto created by Google Service)", the same client
uma-rpg uses. Add `https://uma-quest.web.app/__/auth/handler` under **Authorized redirect URIs** and
`https://uma-quest.web.app` under **Authorized JavaScript origins**. There's no API for it. Q14's sign-in needs it,
not this packet's checks, so ask for it once the site exists and carry on.

### 3. The pipeline

- Set the variables with `gh variable set`, and `DEPLOY_ENABLED=true` last.
- **`firebase.json`** names `"site": "uma-quest"` and rewrites `/api/**` to `quest-api` in `us-central1`. The app shell is
  served `no-cache`, as uma-rpg's is.
- **The site check** (IN7): a script test fails unless `firebase.json`'s site equals the workflow's `HOSTING_SITE`
  default, and the workflow deploys `--only hosting:uma-quest`.
- **The deploy job**, adapted from uma-rpg's:
  - keyless sign-in as `quest-deploy`;
  - build and push the API image to the `quest` images;
  - deploy `quest-api` with `PERSISTENCE=firestore`, `FIRESTORE_DATABASE`, `MASTER_BUCKET`, `CONTENT_BUCKET`,
    `ALLOWED_ORIGIN`, `ALLOWED_EMAIL`, `BUILD_ID` and `FARM_API_URL`;
  - build the web app and deploy it to `hosting:uma-quest`.
- **Its checks:**
  - `/api/health` answers 200 directly and through the site, with `build` equal to the commit;
  - `/api/save` answers 401;
  - the shell is served `no-cache`;
  - uma-rpg's `https://uma-rpg.web.app/api/health` still answers 200 (a guard against a site mix-up).

### 4. The parcel ping (IN18, IN20)

- `GET /api/farm-check` (still behind the owner guard) fetches a Google ID token from the metadata server, with
  `FARM_API_URL` as its audience. It calls `POST {FARM_API_URL}/api/post/ping` and returns the farm's answer. Locally,
  without a metadata server, it answers 503 "not configured".
- Its tests use no network: one for the token request's audience, and one each for the ok and refused answers.
- **Live:** with the owner's token, `/api/farm-check` returns `{ ok: true }` from `farm-api`.

### 5. Isolation (IN21)

With Policy Troubleshooter (`gcloud policy-troubleshoot iam`), check uma-quest's rows of the cloud plan's matrix:
- `quest-api-runtime` is granted on `quest` and refused on `(default)` and `farm`;
- `quest-deploy` can deploy `quest-api` and push to `quest`, and is refused on `rpg-api`, `farm-api`, `rpg` and `farm`.

Record each result in the infrastructure page.

### 6. Docs

[docs/technical/infrastructure.md](../../technical/infrastructure.md): replace "planned" with every live value, and add
the bootstrap's re-run note and the rollback (delete the provider, then the service, the deployer and the runtime
account; the database keeps its delete protection).

## Done when

- A push to `main` deploys, and the workflow's checks pass.
- `/api/farm-check` returns ok from `farm-api` (or, if F2 hasn't landed, its tests pass and the live check is noted
  as waiting on F2).
- Every uma-quest matrix cell comes back as expected.
- uma-rpg's site, `/api/health`, `/api/save` 401 and its push tick are unchanged.
- The billing budget still lists the project.

## Deliver

Commit to `main` (`feat(infra): …`), delete this packet, add a Done row in [the handoff](../README.md) with the
workflow run's link, and log the packet's D-decision (fetch `main` first). uma-rpg's handoff carries the standing
note that marks uma-quest live in its infrastructure page (IN25), so you don't edit uma-rpg from here.
