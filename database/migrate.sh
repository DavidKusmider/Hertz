#!/bin/sh
# Applies every file of database/migrations that has not been applied yet, then
# sets the password of the role that the site uses.
set -eu
# The same rules as in src/server/core/db.ts
export PGHOST="$SUPABASE_DB_HOST" PGPORT=5432 PGDATABASE=postgres PGUSER=postgres PGPASSWORD="$SUPABASE_DB_PASSWORD" PGCONNECT_TIMEOUT=10
case $PGHOST in *.pooler.supabase.com) PGUSER="postgres.$(echo "$SUPABASE_URL" | sed -E 's|^https://([a-z0-9]+)\..*|\1|')" ;; esac
case $PGHOST in
  *.supabase.co | *.supabase.com)
    export PGSSLMODE=verify-full PGSSLROOTCERT="$SUPABASE_DB_CA"
    if [ ! -f "$SUPABASE_DB_CA" ]; then
      echo "The certificate of the database is missing: save it as certificates/supabase.crt (docs/supabase/02-supabase-side.md)"
      exit 1
    fi ;;
esac
# docker compose run --rm migrate psql: any command, with the right address and rights
if [ $# -gt 0 ]; then exec "$@"; fi
psql -v ON_ERROR_STOP=1 -qc "set client_min_messages = warning;
  create schema if not exists hertz_internal;
  create table if not exists hertz_internal.migrations (name text primary key, applied_at timestamptz not null default now());"
for file in /database/migrations/*.sql; do
  name=$(basename "$file")
  if [ "$(psql -tAc "select 1 from hertz_internal.migrations where name = '$name'")" = "1" ]; then continue; fi
  echo "apply $name"
  psql -v ON_ERROR_STOP=1 -q --single-transaction -f "$file" \
    -c "insert into hertz_internal.migrations (name) values ('$name')"
done
# The same calculation as in src/server/core/db.ts
hash() { printf '%s' "$1" | sha256sum | cut -d ' ' -f 1; }
password=$(hash "database:$APP_SECRET")
# Only when it changes: the pooler of Supabase remembers the password of a role,
# and refuses the site for a while after each "alter role". The comment tells which one is set.
mark=$(hash "mark:$password")
if [ "$(psql -tAc "select shobj_description(oid, 'pg_authid') from pg_roles where rolname = 'hertz_app'")" != "$mark" ]; then
  psql -v ON_ERROR_STOP=1 -q --single-transaction -v pw="$password" -v mark="$mark" <<'SQL'
alter role hertz_app password :'pw';
comment on role hertz_app is :'mark';
SQL
fi
echo "The database is ready."
