#!/bin/sh
# Applies every file of database/migrations that has not been applied yet, then
# sets the password of the role that the site uses.
set -eu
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
password=$(printf 'database:%s' "$APP_SECRET" | sha256sum | cut -d ' ' -f 1)
echo "alter role hertz_app password :'pw'" | psql -v ON_ERROR_STOP=1 -q -v pw="$password"
echo "The database is ready."
