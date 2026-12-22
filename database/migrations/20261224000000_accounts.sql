-- The accounts, their sessions and the files belong to Supabase. This file ties
-- them to the tables of Hertz.
--
-- Roles
--   hertz_app      The site signs in with it. Alone, it can only call the functions of hertz_internal.
--   authenticated  The role of Supabase for a signed-in person, taken for the time of one
--                  transaction (src/server/core/db.ts). The rules of each table then decide.

-- ---------------------------------------------------------------- sessions
-- A session works while Supabase keeps it, for 30 days without use at most. When
-- the person has turned on two-factor sign-in, it must also have passed the second step.
create function hertz_internal.is_alive(s auth.sessions) returns boolean
  language sql stable set search_path = '' as $$
  select (s.not_after is null or s.not_after > now())
    and greatest(s.refreshed_at at time zone 'utc', s.created_at) > now() - interval '30 days'
    and not exists (select 1 from auth.users where id = s.user_id and banned_until > now());
$$;

create or replace function public.session_ok() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.sessions s
    where s.id::text = auth.jwt() ->> 'session_id' and s.user_id = auth.uid() and hertz_internal.is_alive(s)
      and (s.aal = 'aal2' or not exists (select 1 from auth.mfa_factors where user_id = s.user_id and status = 'verified')));
$$;

-- For src/server/core/sessions.ts: the names are those of its type "Account".
create function hertz_internal.read_session(person uuid, sid uuid)
  returns table (id uuid, session uuid, email text, "hasPassword" boolean, "hasSecondFactor" boolean, status text, "mayReset" boolean)
  language sql stable security definer set search_path = '' as $$
  select u.id, s.id, u.email::text, coalesce(u.encrypted_password, '') <> '', f.is_on,
    case when f.is_on and s.aal is distinct from 'aal2' then 'second' else 'ok' end,
    -- Opened by the link of an email, less than an hour ago
    exists (select 1 from auth.mfa_amr_claims c where c.session_id = s.id and c.authentication_method = 'otp' and c.created_at > now() - interval '1 hour')
  from auth.sessions s join auth.users u on u.id = s.user_id
  cross join lateral (select exists (select 1 from auth.mfa_factors where user_id = u.id and status = 'verified') as is_on) f
  where s.id = sid and u.id = person and hertz_internal.is_alive(s);
$$;

create or replace function public.my_sessions()
  returns table (id uuid, created_at timestamptz, last_used timestamptz, user_agent text, is_current boolean)
  language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_session();
  return query select s.id, s.created_at, greatest(s.refreshed_at at time zone 'utc', s.created_at), s.user_agent, s.id::text = auth.jwt() ->> 'session_id'
    from auth.sessions s where s.user_id = auth.uid() and hertz_internal.is_alive(s) order by 3 desc;
end $$;

-- ---------------------------------------------------------------- accounts
-- Somebody can write the address of another person in the sign-up form. Their
-- password must not stay when the owner of the address signs up later.
create function hertz_internal.forget_unconfirmed(address text) returns void
  language sql volatile security definer set search_path = '' as $$
  delete from auth.users where email = lower(address) and email_confirmed_at is null and phone_confirmed_at is null;
$$;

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
  delete from auth.users where id = auth.uid();
end $$;

-- For tools/seed-demo.ts: only addresses that cannot receive an email.
create function hertz_internal.prepare_demo(ids uuid[]) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users where id = any (ids) and email not like '%@example.com') then raise exception 'not_demo'; end if;
  update public.users set is_demo = true where id = any (ids);
  insert into public.user_relation (id_user, id_other_user, state_relation)
    select a, b, 1 from unnest(ids) a, unnest(ids) b where a < b on conflict do nothing;
end $$;

-- ---------------------------------------------------------------- files
-- A private bucket, without any rule: only the secret key of the site opens it.
insert into storage.buckets (id, name, public, file_size_limit) values ('hertz', 'hertz', false, 10 * 1024 * 1024 + 64)
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

-- Files whose message no longer exists. The site deletes them (src/server/files.ts).
create function hertz_internal.lost_files() returns setof text
  language sql stable security definer set search_path = '' as $$
  select o.name from storage.objects o
    where o.bucket_id = 'hertz' and o.name like 'shared/%' and o.created_at < now() - interval '1 minute'
      and not exists (select 1 from public.attachment a where 'shared/' || a.id = o.name)
    limit 500;
$$;
drop function public.unused_files(uuid[]);

-- ---------------------------------------------------------------- rights
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'hertz_app') then create role hertz_app login noinherit; end if;
end $$; -- its password: database/migrate.sh
grant authenticated to hertz_app;
grant usage on schema public, hertz_internal to hertz_app;
revoke execute on all functions in schema hertz_internal from public;
grant execute on function hertz_internal.read_session(uuid, uuid), hertz_internal.forget_unconfirmed(text),
  hertz_internal.prepare_demo(uuid[]), hertz_internal.lost_files() to hertz_app;
revoke execute on function public.is_name_free(text) from anon;
grant execute on function public.is_name_free(text) to hertz_app;
