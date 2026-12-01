#!/bin/sh
set -e
if [ -n "$DB_SCHEMA" ]; then
  case "$DATABASE_URL" in *\?*) DATABASE_URL="$DATABASE_URL&schema=$DB_SCHEMA" ;; *) DATABASE_URL="$DATABASE_URL?schema=$DB_SCHEMA" ;; esac
  export DATABASE_URL
fi
npx prisma migrate deploy
exec node dist/index.js
