# Q1 — The workspace and its checks

**uma-quest · Claude · S · Needs: the owner's package access (below) · Unblocks: Q2**

## Why

Q2's pipeline needs something to build and deploy, and CI must prove that this repo can install the five platform
packages before any cloud exists. This is the cloud plan's Step 2 for uma-quest
([uma-rpg docs/design/cloud/plan.md](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/cloud/plan.md),
IN14, IN20, IN22). It is placeholders only: the real stack arrives in Q14.

## Context (read first)

- [The plan](../../design/plan.md), Phase 1, and the decisions D1–D3.
- **uma-rpg is the model:** its root `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, `.npmrc`,
  `scripts/check-size.mjs` (its budget is 230 KB; uma-quest's is 180 KB, NG17), `apps/api` (NestJS, `uma-server`'s
  `AuthGuard`, `/api/health`), and the `verify` job of `.github/workflows/deploy.yml`. Copy, never import.
- **The packages**, all on GitHub Packages under `@luismlorenzana`. Today's versions are `uma-data` 1.3.0, `uma-kit`
  0.17.0, `uma-work` 0.1.0, `uma-server` 0.2.0 and `uma-art` 2.21.0. Check for newer ones when you start, and pin exact
  versions.
- **What exists:** `.gitignore`, `.nvmrc`, `.npmrc`, `scripts/check-private-content.test.mjs` and `.github/workflows/check.yml`
  (the guard alone).

## Decisions made

- **Names:** `@quest/web`, `@quest/api` and `@quest/domain`. pnpm 10.33.0, Node 22 and turbo, as in uma-rpg.
- **`apps/web`:** Vite and React 19, with one static page that says "uma-quest" in uma-kit's theme (import
  `@luismlorenzana/uma-kit/theme.css`). It is not yet a PWA.
- **`apps/api`:** NestJS 11 with `uma-server`'s `AuthGuard` on every route except health:
  - `GET /api/health` → `{ ok: true, build }`, where `build` is `BUILD_ID` or `"local"`;
  - `GET /api/save` → 401 without a token (there is no save yet);
  - `GET /api/farm-check` → 503 `{ ok: false, reason: "not configured" }` while `FARM_API_URL` is unset. Q2 makes it
    mint a token and call the farm's ping.
- **`packages/domain`:** one exported constant and one Vitest test. It depends on `uma-data`, `uma-work` and `uma-art` so
  all five packages install (`uma-kit` from the web, `uma-server` from the API).
- **Auth off locally,** as in uma-rpg: `ALLOWED_EMAIL` unset and a dev flag let the local API answer without a token.
  Copy uma-rpg's approach exactly.
- **Checks:**
  - `pnpm lint` (tsc), `pnpm test`, `pnpm build`;
  - `scripts/check-size.mjs` at 180 KB, with its test;
  - the private-content guard.

  `pnpm test` runs the `scripts/` tests first, as uma-rpg's does.
- **CI:** replace `check.yml` with `deploy.yml`, holding uma-rpg's `verify` job only (install, lint, `test:ci`, build).
  It needs `packages: read` and `NODE_AUTH_TOKEN: ${{ secrets.GITHUB_TOKEN }}`. The deploy job arrives in Q2.
- **Local running:** `.claude/launch.json` with `quest-api` (`pnpm --filter @quest/api dev`, port 8091) and `quest-web`
  (`pnpm --filter @quest/web dev`, port 5184, `/api` proxied to 8091).

## Do

1. The workspace root: `package.json` (scripts `dev`, `build`, `lint`, `test`, `test:ci`, `web`, `api`),
   `pnpm-workspace.yaml`, `turbo.json` and `tsconfig.base.json` (strict, `noUncheckedIndexedAccess`).
2. The three placeholders above, each with a test.
3. Copy `check-size.mjs` and its test with the 180 KB budget, and add the step to the web build as uma-rpg does.
4. `deploy.yml` (verify only); delete `check.yml`.
5. `.claude/launch.json`.
6. Write the commands into `AGENTS.md` (its Commands section) and the layout into `README.md`.

## Done when

- Locally: `NODE_AUTH_TOKEN=$(gh auth token) pnpm install`, then `pnpm lint && pnpm test && pnpm build` pass.
- Locally: `/api/health` answers 200 and `/api/save` 401 with auth on (`ALLOWED_EMAIL` set). The page loads on 5184, and
  its `/api/health` comes through the proxy.
- CI is green on `main`. If the install fails with 403 or 404 on `@luismlorenzana/*`, the owner's step below isn't done
  yet: stop and say so in one line.
- `git status` shows no `content/`.

## The owner's step (once, before CI can install)

On GitHub, for each of `uma-data`, `uma-kit`, `uma-work`, `uma-server` and `uma-art`: open the package's
**Package settings** → **Manage Actions access** → **Add repository** → `uma-quest` with **Read**. That's five entries,
and GitHub has no API for it. uma-farm's F1 needs the same five, so the owner can do all ten in one sitting.

## Deliver

Commit to `main` (Conventional Commits, `feat(workspace): …`). Then delete this packet, add a Done row in
[the handoff](../README.md), and log a D-decision for anything you decided (fetch `main` first).
