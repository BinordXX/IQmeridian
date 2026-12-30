# IQMeridian development instructions

## Start every assignment

For product work, read [product requirements](docs/PRODUCT_REQUIREMENTS.md) and [mobile navigation](docs/MOBILE_NAVIGATION.md). Keep consumer copy publication-ready. Do not display fabricated data, internal development labels or unfinished controls. Preserve honest score limitations and administrative control of content. Planned features do not authorize changing live access, billing, publication or retirement policies.

1. Read this file, [development status](docs/DEVELOPMENT_STATUS.md), [roadmap](docs/ROADMAP.md) and applicable directory instructions. Preserve [web instructions](apps/web/AGENTS.md) and [mobile instructions](apps/mobile/AGENTS.md). Read the local Next.js guides before web code changes. Follow the Expo SDK documentation and agent CLI workflow for mobile.
2. Run `git status --short --branch`, `git diff --stat`, `git diff --cached --stat` and inspect relevant diffs and untracked files. Check current manifests, implementation, tests and callers. Treat the records as dated evidence. Resolve discrepancies from current code and behavior.
3. Identify the approved scope, dependencies and observable acceptance criteria. Complete coherent feature batches across affected clients, API, persistence, integration and tests. Preserve working behavior and user edits. Do not rebuild features from scratch or expand into unrelated roadmap work.
4. Proceed autonomously through implementation and verification. Diagnose failures, fix in-scope causes and rerun checks. Distinguish existing failures from regressions. If blocked, finish independent work and record the exact remaining prerequisite.

## Architecture and boundaries

- Root pnpm workspaces cover apps and packages. Turborepo dispatches only declared scripts. Check package.json for pinned pnpm and .github/workflows/ci.yml for CI Node. Use `corepack.cmd pnpm` in Windows PowerShell. Respect the root lockfile and avoid incidental dependency upgrades.
- apps/api is NestJS. Start with src/app.module.ts, controllers, DTOs, guards, services and prisma/schema.prisma. PostgreSQL owns structured data. Redis provides transient state. Review migrations and compatibility before applying schema changes. Generate Prisma Client when required.
- apps/web uses Next.js App Router and Auth.js. Trace src/auth.ts, app route handlers, server helpers and feature components before changing session or role routing.
- apps/mobile uses Expo Router, React Native and TypeScript. Support Android and iOS together. Reuse NestJS contracts through src/auth and route guards in src/app. Keep API authorization authoritative. Use Expo-compatible dependency installation per the local instructions.
- apps/psychometrics is an internal FastAPI service with Pydantic schemas and baseline and IRT scoring. Follow NestJS session finalisation, scoring request construction, persistence and result visibility together. A finalised session may still need scoring recovery. Preserve versioning, item parameters, auditability and reproducibility. Require regression fixtures for algorithm changes.
- packages contains types, config, UI and ESLint/TypeScript tooling. Confirm actual exports before reuse. Follow nearby strict types, naming and component patterns, local lint rules and Prettier configuration. Keep validation at boundaries and business rules in services.
- docker/docker-compose.dev.yml defines local PostgreSQL, Redis, S3-compatible storage and psychometrics. See [environment guidance](docs/environment.md) and [storage strategy](docs/docs/storage-strategy.md). Keep object metadata in PostgreSQL and file access private.

## Security and data

- Enforce identity, role, organisation membership, resource ownership, invitation scope and result visibility in the API. Exercise allowed and denied cases. Preserve audit events, throttling, verification, revocation and server-controlled timing. Never trust client role claims or ship answer keys.
- Keep service tokens server-side and require internal authentication for scoring. Keep production configuration fail-closed. Never expose secrets, raw session or email tokens, credentials, personal responses or private scores in logs, examples, Git or public environment variables.
- Use native SecureStore for the refresh token and memory for access tokens. Preserve session expiry, logout cleanup and bounded refresh retries. Public Expo variables are bundled. Use trusted development LAN addresses for phones and HTTPS for releases.
- Preserve environment files. Use isolated test data. Avoid destructive Git, Docker and database operations, broad cleanup, resets, forced checkouts, volume removal and unsolicited migrations or seeds. Do not send real emails or alter production data as a test.

## Validate from the repository root

Choose commands for each affected area. Use the project's configured development environment. Inspect scripts before execution. Root format writes broadly and API lint includes --fix. Prefer explicit paths and read-only checks during review.

```powershell
corepack.cmd pnpm --filter api run prisma:generate
corepack.cmd pnpm --filter api run typecheck
corepack.cmd pnpm --filter api exec eslint src test
corepack.cmd pnpm --filter api exec jest --runInBand
corepack.cmd pnpm --filter api run test:rbac
corepack.cmd pnpm --filter api run test:e2e
corepack.cmd pnpm --filter web run typecheck
corepack.cmd pnpm --filter web run lint
corepack.cmd pnpm --filter web run build
corepack.cmd pnpm --filter mobile exec tsc --noEmit
corepack.cmd pnpm --filter mobile exec eslint src scripts/auth.test.mjs
node --test --test-isolation=none apps/mobile/scripts/auth.test.mjs
corepack.cmd pnpm exec prettier --check AGENTS.md docs/DEVELOPMENT_STATUS.md docs/ROADMAP.md
```

- Replace Prettier paths with changed files as appropriate. Use Node 24 or a compatible newer runtime for direct TypeScript imports in the mobile tests. Run API e2e only against isolated services. For Python use Python 3.12 with apps/psychometrics/requirements.txt installed and run `python -m pytest -q` from apps/psychometrics.
- For mobile also run the local Expo CLI checks, bundle both platforms and exercise devices. For web exercise affected routes, redirects, keyboard navigation and failure states. Validate cross-service flows with realistic fixtures. Never equate a successful build with a completed user journey.

## Finish each assignment

Update both project records with verified outcomes, date, relevant revision, tests, limitations, blockers and next acceptance criteria. Preserve historical evidence and mark superseded results clearly. Review final status, scoped diffs, untracked files and `git diff --check`. Prepare a review summary listing completed functionality, exact changed files, checks and failures, outstanding issues and the next recommended milestone. Leave changes available for review. Do not commit or push without explicit authorization.
