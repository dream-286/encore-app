#!/usr/bin/env bash
# Applies the migrations to a scratch database on plain Postgres and runs the
# RLS tests. Needs psql and a server you can create databases on, set through
# the usual PG* variables (PGHOST, PGUSER, PGPASSWORD ...).
set -euo pipefail
cd "$(dirname "$0")/.."
DB="encore_test_$$"
createdb "$DB"
trap 'dropdb --if-exists "$DB"' EXIT
psql -X -q -v ON_ERROR_STOP=1 -d "$DB" -f tests/supabase_stub.sql
for f in migrations/*.sql; do
  psql -X -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f"
done
psql -X -q -A -t -v ON_ERROR_STOP=1 -d "$DB" -f tests/rls_test.sql 2>&1 | sed -n "s/.*NOTICE:  //p; /ERROR/p; /passed/p"
