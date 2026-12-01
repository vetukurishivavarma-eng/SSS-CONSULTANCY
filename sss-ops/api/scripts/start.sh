#!/bin/sh
set -e
if [ -n "$DB_SCHEMA" ]; then
  case "$DATABASE_URL" in *\?*) DATABASE_URL="$DATABASE_URL&schema=$DB_SCHEMA" ;; *) DATABASE_URL="$DATABASE_URL?schema=$DB_SCHEMA" ;; esac
  export DATABASE_URL
fi
npx prisma migrate deploy
if [ -n "$SEED_PASSWORD" ]; then npx tsx prisma/seed.ts || echo "seed skipped"; fi
exec node dist/index.js
