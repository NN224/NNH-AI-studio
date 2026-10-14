#!/usr/bin/env bash
# Builds a local Postgres 17 + pgvector database from lib/db/schema.ts.
# Order follows .context/2026-08-10-migration-runbook.md:
# extension -> drizzle-kit push -> functions -> triggers -> fts fix (0052).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="$ROOT/docker-compose.local.yml"
CONTAINER="nnh-local-db"
LOCAL_URL="postgresql://nnh:nnh@localhost:54329/nnh"
OBJECTS_DIR="$HOME/nnh-backups/db-objects"

log() { printf '\n==> %s\n' "$*"; }

start_db() {
  log "Starting $CONTAINER"
  docker compose -f "$COMPOSE_FILE" up -d db
}

wait_for_health() {
  log "Waiting for the database to become healthy"
  local status=""
  for _ in $(seq 1 60); do
    status="$(docker inspect -f '{{.State.Health.Status}}' "$CONTAINER" 2>/dev/null || true)"
    if [[ "$status" == "healthy" ]]; then
      echo "Database is healthy."
      return 0
    fi
    sleep 2
  done
  echo "Database did not become healthy (last status: ${status:-unknown})." >&2
  exit 1
}

# Runs SQL from stdin inside the container.
psql_in() {
  docker exec -i "$CONTAINER" psql -U nnh -d nnh "$@"
}

create_extension() {
  log "Enabling pgvector"
  # The schema uses vector(768) but never creates the extension.
  echo 'CREATE EXTENSION IF NOT EXISTS vector;' | psql_in -v ON_ERROR_STOP=1
}

push_schema() {
  log "Pushing lib/db/schema.ts with drizzle-kit"
  # drizzle.config.ts loads .env.local via dotenv, which does not override
  # variables already set, so this URL wins for this command only.
  (cd "$ROOT" && DATABASE_URL="$LOCAL_URL" pnpm drizzle-kit push)
}

# Applies one SQL file if present. No ON_ERROR_STOP: objects that reference
# Supabase-only schemas (auth.*) are expected to fail without blocking the rest.
apply_sql_file() {
  local file="$1"
  if [[ ! -f "$file" ]]; then
    echo "SKIP: $file not found."
    return 0
  fi
  log "Applying $file"
  psql_in < "$file"
}

apply_db_objects() {
  apply_sql_file "$OBJECTS_DIR/functions.sql"
  apply_sql_file "$OBJECTS_DIR/triggers.sql"
  apply_sql_file "$OBJECTS_DIR/handle_new_user.sql"
}

apply_fts_fix() {
  local matches=("$ROOT"/drizzle/0052*.sql)
  if [[ ! -f "${matches[0]}" ]]; then
    echo "SKIP: no drizzle/0052*.sql file found."
    return 0
  fi
  apply_sql_file "${matches[0]}"
}

print_next_steps() {
  log "Done"
  cat <<MSG
Put this line in .env.local (keep the production line commented out):

DATABASE_URL=$LOCAL_URL

Reminder: NEXT_PUBLIC_SUPABASE_URL and Supabase Auth still point at the
Supabase project. This setup replaces the database only, not auth or storage.
Review any psql ERROR lines above; auth.* objects are expected to fail.
MSG
}

main() {
  command -v docker >/dev/null || { echo "docker is required." >&2; exit 1; }
  command -v pnpm >/dev/null || { echo "pnpm is required." >&2; exit 1; }
  start_db
  wait_for_health
  create_extension
  push_schema
  apply_db_objects
  apply_fts_fix
  print_next_steps
}

main "$@"
