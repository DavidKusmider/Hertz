#!/bin/sh
# Applies every file of supabase/migrations that has not been applied yet.
set -eu
psql -v ON_ERROR_STOP=1 -qc "create schema if not exists hertz_internal;
  create table if not exists hertz_internal.migrations (name text primary key, applied_at timestamptz not null default now());"
for file in /migrations/*.sql; do
  name=$(basename "$file")
  if [ "$(psql -tAc "select 1 from hertz_internal.migrations where name = '$name'")" = "1" ]; then
    echo "skip  $name"
    continue
  fi
  echo "apply $name"
  psql -v ON_ERROR_STOP=1 -q --single-transaction -f "$file" \
    -c "insert into hertz_internal.migrations (name) values ('$name')"
done
