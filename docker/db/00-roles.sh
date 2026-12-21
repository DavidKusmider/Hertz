#!/bin/sh
# Runs once, on an empty data volume. Creates the roles that the Supabase
# services expect. Tables come later, from supabase/migrations.
set -eu
psql -v ON_ERROR_STOP=1 -v pw="$POSTGRES_PASSWORD" --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create role authenticator login noinherit password :'pw';
grant anon, authenticated, service_role to authenticator;

create role supabase_auth_admin login noinherit createrole password :'pw';
create schema auth authorization supabase_auth_admin;
alter role supabase_auth_admin set search_path = auth;
select format('grant create on database %I to supabase_auth_admin', current_database()) \gexec
grant usage on schema auth to anon, authenticated, service_role;
SQL
