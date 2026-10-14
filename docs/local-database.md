# Local database

## Why

`.env.local` points `DATABASE_URL` at the production Supabase project, so every
local `pnpm dev`, script and test run reads from production and counts against
its egress quota. This setup gives you a local Postgres 17 + pgvector database
built from `lib/db/schema.ts`, so day-to-day work stays off production.

## Start

Requires Docker and pnpm.

```bash
bash scripts/local-db-setup.sh
```

The script:

1. Starts the `nnh-local-db` container from `docker-compose.local.yml`
   (port `54329`, user/password/database all `nnh`) and waits for its healthcheck.
2. Runs `CREATE EXTENSION IF NOT EXISTS vector;` (the schema uses `vector(768)`
   but never creates the extension).
3. Runs `pnpm drizzle-kit push` against the local database only.
4. Applies `~/nnh-backups/db-objects/functions.sql`, `triggers.sql` and
   `handle_new_user.sql`, then `drizzle/0052*.sql` (the `fts` fix). Missing files
   are skipped with a message.

Read the output for psql `ERROR` lines. Objects that reference Supabase-only
schemas such as `auth.users` are expected to fail locally.

The schema is built from `schema.ts`, not by replaying the `drizzle/` migration
chain, which would bring back dead tables.

## Switch `.env.local` to the local database

Comment out the production line and add the local one:

```bash
# DATABASE_URL=<production Supabase URL>
DATABASE_URL=postgresql://nnh:nnh@localhost:54329/nnh
```

Restart `pnpm dev` after changing it.

## Switch back to production

Uncomment the production `DATABASE_URL` line, comment out the local one, and
restart `pnpm dev`.

## Not covered

- **Supabase Auth**: `NEXT_PUBLIC_SUPABASE_URL` and the Supabase keys still point
  at the Supabase project, so sign-in still talks to Supabase. A user who signs
  in has no matching `profiles` row locally until you create one.
- **Supabase Storage**: uploads and media still go to Supabase Storage.
- **Seed data**: the local database starts empty. Nothing is copied from
  production.

## Reset

Delete the container and its data volume, then run the setup again:

```bash
docker compose -f docker-compose.local.yml down -v
bash scripts/local-db-setup.sh
```

To stop the database without losing data:
`docker compose -f docker-compose.local.yml down`.
