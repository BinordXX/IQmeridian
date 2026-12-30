# Environment strategy

## Assessment graphics storage

After building the API and applying the graphics migration, run `node --env-file=../../.env.api local-graphics.mjs --check` from apps/api with the development database and MinIO running. This checks the local target and creates the private bucket if missing. Omit `--check` to start the local API. Use `--console-mail` only for local development without real email delivery. The launcher reads development credentials from the existing Compose file. Never use it for deployed environments.

For deployed API processes configure GRAPHICS_ENDPOINT (HTTPS), GRAPHICS_BUCKET, GRAPHICS_REGION, GRAPHICS_ACCESS_KEY and GRAPHICS_SECRET_KEY through the server secret store. Use a private bucket and credentials limited to reading and writing assessment-graphics/ objects. Do not expose credentials in Expo or Next public variables. Back up PostgreSQL metadata and objects together. Archiving preserves published references.

## Root

- `.env.example` documents all required variables.

## Frontend

- `apps/web/.env.local` contains local web variables.
- Only `NEXT_PUBLIC_*` variables are exposed to the browser.

## Backend

- `apps/api/.env` contains backend-only variables.

## Rules

- Never commit real secrets.
- Keep variable names uppercase.
- Use `NEXT_PUBLIC_*` only for browser-safe values.
