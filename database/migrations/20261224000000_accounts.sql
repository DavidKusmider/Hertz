-- Hertz keeps its accounts itself: one PostgreSQL database, no other service.
--
-- Roles
--   hertz_app   The site signs in with it. Alone, it reads the accounts and nothing else.
--   hertz_user  Taken for the time of one transaction, for one person (src/server/db.ts).
--               The rules of each table then decide.

-- ---------------------------------------------------------------- accounts
create table auth.account (
  id uuid primary key default gen_random_uuid(),
  email text unique check (email = lower(email)),
  -- $argon2id$..., or $2a$... (bcrypt) until the next sign-in of an old account
  password_hash text,
  confirmed_at timestamptz,
  -- Encrypted by the site with APP_SECRET. Active once totp_since is set.
  totp_secret text,
  totp_since timestamptz,
  totp_last bigint not null default 0,
  created_at timestamptz not null default now()
);
create table auth.identity (
  provider text not null,
  subject text not null,
  id_account uuid not null references auth.account (id) on delete cascade,
  primary key (provider, subject)
);
-- Only hashes: a copy of the database opens no session and no link.
create table auth.session (
  id uuid primary key default gen_random_uuid(),
  token_hash bytea not null unique,
  id_account uuid not null references auth.account (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_used timestamptz not null default now(),
  user_agent text,
  second_step boolean not null default false,
  -- Set by the link of a "forgotten password" email
  may_reset_until timestamptz
);
create index session_account_idx on auth.session (id_account);
create table auth.mail_link (
  token_hash bytea primary key,
  id_account uuid not null references auth.account (id) on delete cascade,
  kind text not null check (kind in ('confirm', 'reset')),
  expires_at timestamptz not null
);

insert into auth.account (id, email, password_hash, confirmed_at, created_at, totp_secret, totp_since)
  select u.id, nullif(lower(u.email), ''), nullif(u.encrypted_password, ''), u.email_confirmed_at, coalesce(u.created_at, now()), f.secret, f.created_at
  from auth.users u
  left join lateral (select secret, created_at from auth.mfa_factors where user_id = u.id and status = 'verified' limit 1) f on true;
insert into auth.identity (provider, subject, id_account)
  select replace(provider, '_oidc', ''), provider_id, user_id from auth.identities where provider <> 'email';

-- ---------------------------------------------------------------- the old service goes away
do $$
declare one record;
begin
  -- The tables of Hertz now follow auth.account.
  for one in select conrelid::regclass as tab, conname, (select attname from pg_attribute where attrelid = conrelid and attnum = conkey[1]) as col
    from pg_constraint where contype = 'f' and confrelid = 'auth.users'::regclass and connamespace = 'public'::regnamespace
  loop
    execute format('alter table %s drop constraint %I', one.tab, one.conname);
    execute format('alter table %s add constraint %I foreign key (%I) references auth.account (id) on delete cascade', one.tab, one.conname, one.col);
  end loop;
  for one in select tablename as name from pg_tables where schemaname = 'auth' and tablename not in ('account', 'identity', 'session', 'mail_link') loop
    execute format('drop table auth.%I cascade', one.name);
  end loop;
  for one in select typname as name from pg_type where typnamespace = 'auth'::regnamespace and typtype = 'e' loop
    execute format('drop type auth.%I cascade', one.name);
  end loop;
end $$;
drop function public.create_user(), public.check_my_password(text);

-- Who asks? Set by the site at the beginning of each transaction.
create or replace function auth.uid() returns uuid language sql stable
  as $$ select nullif(current_setting('hertz.account', true), '')::uuid $$;
create function auth.session_id() returns uuid language sql stable
  as $$ select nullif(current_setting('hertz.session', true), '')::uuid $$;

-- The database checks the session again by itself, second step included.
create or replace function public.session_ok() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.session s join auth.account a on a.id = s.id_account
    where s.id = auth.session_id() and a.id = auth.uid() and (a.totp_since is null or s.second_step));
$$;
do $$
declare one record;
begin
  -- "select": asked once for each request, not once for each row.
  for one in select tablename as name from pg_policies where schemaname = 'public' and policyname = 'second_step' loop
    execute format('alter policy second_step on public.%I using ((select public.session_ok())) with check ((select public.session_ok()))', one.name);
  end loop;
  for one in select p.oid::regprocedure as name from pg_proc p where p.pronamespace = 'auth'::regnamespace and proname not in ('uid', 'session_id') loop
    execute format('drop function %s cascade', one.name);
  end loop;
end $$;

-- ---------------------------------------------------------------- functions
-- A new account and its public profile. The name gets a number when it is taken.
create function auth.create_account(new_email text, new_hash text, new_name text, new_picture text, is_confirmed boolean) returns uuid
  language plpgsql security definer set search_path = '' as $$
declare
  made uuid;
  base text := coalesce(nullif(left(trim(new_name), 30), ''), 'user');
  candidate text := base;
begin
  insert into auth.account (email, password_hash, confirmed_at)
    values (lower(new_email), new_hash, case when is_confirmed then now() end) returning id into made;
  while exists (select 1 from public.users where lower(user_pseudo) = lower(candidate)) loop
    candidate := base || '-' || floor(random() * 90000 + 10000)::int;
  end loop;
  insert into public.users (id, user_pseudo, user_profile_picture) values (made, candidate, coalesce(new_picture, ''));
  return made;
end $$;

-- For tools/seed-demo.ts: only addresses that cannot receive an email.
create function auth.prepare_demo(ids uuid[]) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.account where id = any (ids) and email not like '%@example.com') then raise exception 'not_demo'; end if;
  update public.users set is_demo = true where id = any (ids);
  insert into public.user_relation (id_user, id_other_user, state_relation)
    select a, b, 1 from unnest(ids) a, unnest(ids) b where a < b on conflict do nothing;
end $$;

create or replace function public.my_sessions()
  returns table (id uuid, created_at timestamptz, last_used timestamptz, user_agent text, is_current boolean)
  language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_session();
  return query select s.id, s.created_at, s.last_used, s.user_agent, s.id = auth.session_id()
    from auth.session s where s.id_account = auth.uid() order by s.last_used desc;
end $$;

create or replace function public.end_session(sid uuid) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_session();
  delete from auth.session where id = sid and id_account = auth.uid();
end $$;

create or replace function public.delete_my_account() returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_session();
  -- Groups survive: a co-admin, or else the oldest member, becomes the owner.
  update public."group" g set id_user_creator = heir.id_user
    from (select distinct on (id_group) id_group, id_user from public.user_group
          where id_user <> auth.uid() order by id_group, is_admin desc, id) heir
    where g.id_user_creator = auth.uid() and not g.is_direct and heir.id_group = g.id;
  delete from public."group" where is_direct and id in (select id_group from public.user_group where id_user = auth.uid());
  delete from auth.account where id = auth.uid();
end $$;

-- ---------------------------------------------------------------- roles
do $$
declare name text;
begin
  foreach name in array array['authenticator', 'supabase_auth_admin', 'service_role', 'anon'] loop
    if exists (select 1 from pg_roles where rolname = name) then
      execute format('reassign owned by %I to current_user', name);
      execute format('drop owned by %I', name);
      begin
        execute format('drop role %I', name);
      exception when dependent_objects_still_exist then
        raise notice 'The role % is used by another database: it stays.', name;
      end;
    end if;
  end loop;
end $$;
alter role authenticated rename to hertz_user;
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'hertz_app') then create role hertz_app login noinherit; end if;
end $$; -- its password: database/migrate.sh
grant hertz_user to hertz_app;

grant usage on schema auth to hertz_app, hertz_user;
revoke all on all tables in schema auth from public, hertz_user;
grant select, insert, update, delete on all tables in schema auth to hertz_app;
revoke execute on all functions in schema auth from public;
grant execute on function auth.uid(), auth.session_id() to hertz_user;
grant execute on function auth.create_account(text, text, text, text, boolean), auth.prepare_demo(uuid[]) to hertz_app;
grant usage on schema public to hertz_app;
grant execute on function public.is_name_free(text) to hertz_app;
