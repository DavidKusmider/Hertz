-- Hertz used to delegate its accounts to another service, which made the schema
-- "auth" itself. On a new database, this file makes the few parts of it that
-- the next files mention. 20261224000000_accounts.sql then replaces them all.
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'auth') then return; end if;

  create schema auth;
  -- Roles belong to the whole server: another database may have them already.
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then create role supabase_auth_admin nologin; end if;
  grant usage on schema auth to authenticated;

  create table auth.users (id uuid primary key, email text, encrypted_password text, email_confirmed_at timestamptz,
    raw_user_meta_data jsonb, created_at timestamptz);
  create table auth.identities (provider text, provider_id text, user_id uuid);
  create table auth.mfa_factors (user_id uuid, status text, secret text, created_at timestamptz);
  execute 'create function auth.uid() returns uuid language sql stable as ''select null::uuid''';
  execute 'create function auth.jwt() returns jsonb language sql stable as ''select null::jsonb''';
end $$;
