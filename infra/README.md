# Uma Quest's cloud

What's left in GCP project `uma-rpg`, listed on 26 December 2026. The old API (`quest-api`) and its database (`quest`) were deleted
on 25 December ([uma-platform #267](https://github.com/luismlorenzana/uma-platform/issues/267)). The new game's scaffold brings its
own service and save bucket ([uma-platform #273](https://github.com/luismlorenzana/uma-platform/issues/273)).

| Piece | Value |
|---|---|
| **Site** | https://uma-quest.web.app, Hosting site `uma-quest`. It serves [the placeholder](../apps/placeholder/README.md) |
| **Firebase web app** | *Uma Quest web*. Its public config is `harvest/next/env.production` until the scaffold moves it |
| **Deployer** | `quest-deploy`: Hosting admin, writes to the `quest` images. Hosting admin covers the whole project, so every deploy names its site and `scripts/check-hosting-site.mjs` checks it |
| **Deploy sign-in** | Provider `uma-quest` in the pool `github-actions`, for this repo's `main` only |
| **Runtime account** | `quest-api-runtime`: reads master data and `gs://uma-quest-content`. The new game reuses it |
| **Images** | Artifact Registry `quest`, empty, keeps the last 3 |
| **Private content** | `gs://uma-quest-content`: private, versioned, `us-central1` |
| **Repository variables** | `GCP_PROJECT_ID`, `HOSTING_SITE`, `WIF_PROVIDER`, `DEPLOY_SA` and `DEPLOY_ENABLED` run the deploy. `CONTENT_BUCKET`, `MASTER_BUCKET` and `ALLOWED_EMAIL` wait for the new API |

**Left over, and harmless:** the variables `FIRESTORE_DATABASE` and `FARM_API_URL`, and the runtime account's grant on the deleted
database (`quest-database-only`). The new API's packet can drop them.

**Shared with the other games:** Google sign-in and the one allowed email, the `github-actions` pool, the $5 budget alert, and
read-only access to `gs://uma-platform-master-data`.

## Rules

- **Never change the active gcloud account.** Scope every command:
  `CLOUDSDK_ACTIVE_CONFIG_NAME=default CLOUDSDK_CORE_PROJECT=uma-rpg gcloud …`, and never `gcloud config set`.
- **Never touch another app's pieces** in this project, or `art-private/` in any bucket.
- **Never run `bootstrap.sh`.** It records how the pieces above are made, and it changes accounts and grants. The new game's
  scaffold replaces it.
