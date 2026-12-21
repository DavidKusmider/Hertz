-- Keys made in the browser, friend requests, direct chats, unread counts,
-- notifications, files, reactions, disappearing messages and sessions.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- access
-- Two-factor sign-in is optional. Once a person turns it on, a session that
-- has not passed the second step can read and write nothing.
create or replace function public.session_ok() returns boolean
  language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    or not exists (select 1 from auth.mfa_factors where user_id = auth.uid() and status = 'verified'));
$$;

create or replace function public.require_session() returns void
  language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.session_ok() then raise exception 'not_allowed' using errcode = '42501'; end if;
end $$;

-- ---------------------------------------------------------------- people
alter table public.users add column if not exists is_demo boolean not null default false;
-- Earlier keys were made by the server. They are replaced at the next sign-in.
update public.users set public_key = null where public_key not like 'v3.%';

update public.users u set user_pseudo = left(u.user_pseudo, 30) || '-' || left(u.id::text, 6)
  where exists (select 1 from public.users o where lower(o.user_pseudo) = lower(u.user_pseudo) and o.id < u.id);
create unique index if not exists users_pseudo_key on public.users (lower(user_pseudo));
alter table public.users add constraint users_pseudo_length check (char_length(user_pseudo) between 1 and 40) not valid;

create or replace function public.is_name_free(name text) returns boolean
  language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.users where lower(user_pseudo) = lower(trim(name)));
$$;

create or replace function public.create_user() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}');
  base text := left(trim(coalesce(
    nullif(meta ->> 'user_name', ''), nullif(meta ->> 'full_name', ''), nullif(meta ->> 'name', ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'user')), 30);
  candidate text := base;
begin
  while exists (select 1 from public.users where lower(user_pseudo) = lower(candidate)) loop
    candidate := base || '-' || floor(random() * 90000 + 10000)::int;
  end loop;
  insert into public.users (id, user_pseudo, user_profile_picture)
    values (new.id, candidate, coalesce(meta ->> 'avatar_url', meta ->> 'picture', ''));
  return new;
end $$;

-- The private key, encrypted in the browser with the recovery phrase.
create table public.user_backup (
  id_user uuid primary key references public.users (id) on delete cascade,
  backup text not null check (char_length(backup) < 20000),
  updated_at timestamptz not null default now()
);

create or replace function public.save_identity(new_key text, new_backup text) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_session();
  if new_key not like 'v3.%' or char_length(new_key) > 2000 then raise exception 'bad_key'; end if;
  update public.users set public_key = new_key where id = auth.uid();
  insert into public.user_backup (id_user, backup) values (auth.uid(), new_backup)
    on conflict (id_user) do update set backup = excluded.backup, updated_at = now();
end $$;

-- ---------------------------------------------------------------- friends: 0 = asked, 1 = accepted
update public.user_relation set state_relation = 1;
alter table public.user_relation alter column state_relation set not null;
alter table public.user_relation add constraint user_relation_state check (state_relation in (0, 1));

create or replace function public.is_friend(other uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_relation where state_relation = 1
    and ((id_user = auth.uid() and id_other_user = other) or (id_other_user = auth.uid() and id_user = other)));
$$;

create or replace function public.relation_defaults() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  -- Demo accounts accept at once.
  new.state_relation := case when (select is_demo from public.users where id = new.id_other_user) then 1 else 0 end;
  return new;
end $$;
create or replace trigger relation_defaults before insert on public.user_relation
  for each row when (auth.uid() is not null) execute function public.relation_defaults();

create policy relation_accept on public.user_relation for update to authenticated
  using (id_other_user = auth.uid()) with check (id_other_user = auth.uid() and state_relation = 1);
grant update (state_relation) on public.user_relation to authenticated;

-- ---------------------------------------------------------------- groups
alter table public."group" add column if not exists is_direct boolean not null default false;
alter table public."group" add column if not exists direct_key text unique;
alter table public."group" add column if not exists message_ttl integer
  check (message_ttl in (3600, 86400, 604800, 2592000));
alter table public.user_group add column if not exists last_read bigint not null default 0;

create policy user_group_read_mark on public.user_group for update to authenticated
  using (id_user = auth.uid()) with check (id_user = auth.uid());
-- Groups are only made by the functions below.
revoke insert on public."group", public.user_group from authenticated;
grant update (last_read) on public.user_group to authenticated;

create or replace function public.create_group(name text, members uuid[]) returns uuid
  language plpgsql security definer set search_path = '' as $$
declare gid uuid; member uuid;
begin
  perform public.require_session();
  if char_length(trim(name)) not between 1 and 80 or cardinality(members) not between 1 and 49 then raise exception 'bad_group'; end if;
  foreach member in array members loop
    if member <> auth.uid() and not public.is_friend(member) then raise exception 'not_friend'; end if;
  end loop;
  insert into public."group" (group_name, id_user_creator) values (trim(name), auth.uid()) returning id into gid;
  insert into public.user_group (id_group, id_user) select distinct gid, m from unnest(array_append(members, auth.uid())) m;
  return gid;
end $$;

create or replace function public.open_direct(other uuid) returns uuid
  language plpgsql security definer set search_path = '' as $$
declare gid uuid; pair text := least(auth.uid(), other)::text || ':' || greatest(auth.uid(), other)::text;
begin
  perform public.require_session();
  if not public.is_friend(other) then raise exception 'not_friend'; end if;
  insert into public."group" (id_user_creator, is_direct, direct_key) values (auth.uid(), true, pair)
    on conflict (direct_key) do update set direct_key = excluded.direct_key returning id into gid;
  insert into public.user_group (id_group, id_user) values (gid, auth.uid()), (gid, other) on conflict (id_group, id_user) do nothing;
  return gid;
end $$;

create or replace function public.add_member(gid uuid, person uuid) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_session();
  if not exists (select 1 from public."group" where id = gid and id_user_creator = auth.uid() and not is_direct)
    or not public.is_friend(person) or (select count(*) from public.user_group where id_group = gid) >= 50
  then raise exception 'not_allowed' using errcode = '42501'; end if;
  insert into public.user_group (id_group, id_user, last_read)
    select gid, person, coalesce(max(id), 0) from public.message where id_group = gid
    on conflict (id_group, id_user) do nothing;
end $$;

create or replace function public.set_message_ttl(gid uuid, seconds integer) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_session();
  if not public.is_group_member(gid) then raise exception 'not_allowed' using errcode = '42501'; end if;
  update public."group" set message_ttl = seconds where id = gid;
end $$;

-- ---------------------------------------------------------------- messages
alter table public.message add column if not exists edited_at timestamptz;
alter table public.message add column if not exists expires_at timestamptz;
alter table public.message add constraint message_size check (char_length(content) <= 200000) not valid;
create index if not exists message_expiry_idx on public.message (expires_at) where expires_at is not null;

-- Files are stored encrypted by the app; this table says who may read them.
create table public.attachment (
  id uuid primary key default gen_random_uuid(),
  id_user uuid not null default auth.uid() references public.users (id) on delete cascade,
  id_group uuid not null references public."group" (id) on delete cascade,
  id_message bigint references public.message (id) on delete cascade,
  size integer not null check (size between 1 and 10500000),
  created_at timestamptz not null default now()
);
create index attachment_message_idx on public.attachment (id_message);

create or replace function public.message_defaults() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.expires_at := now() + make_interval(secs => (select message_ttl from public."group" where id = new.id_group));
  elsif new.content is distinct from old.content then
    new.edited_at := now();
    if new.content is null then -- deleted: nothing of it stays
      delete from public.attachment where id_message = new.id;
      delete from public.reaction where id_message = new.id;
    end if;
  end if;
  return new;
end $$;
create or replace trigger message_defaults before insert or update on public.message
  for each row execute function public.message_defaults();

drop policy message_read on public.message;
create policy message_read on public.message for select to authenticated
  using (public.is_group_member(id_group) and (expires_at is null or expires_at > now()));
create policy message_edit_own on public.message for update to authenticated
  using (id_user = auth.uid() and content is not null and public.is_group_member(id_group))
  with check (id_user = auth.uid());
revoke insert, delete on public.message from authenticated;
grant update (content) on public.message to authenticated;

create or replace function public.send_message(gid uuid, body text, file uuid default null) returns public.message
  language plpgsql security definer set search_path = '' as $$
declare sent public.message;
begin
  perform public.require_session();
  if not public.is_group_member(gid) or body is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  insert into public.message (id_group, id_user, content) values (gid, auth.uid(), body) returning * into sent;
  if file is not null then
    update public.attachment set id_message = sent.id
      where id = file and id_user = auth.uid() and id_group = gid and id_message is null;
    if not found then raise exception 'bad_file'; end if;
  end if;
  update public.user_group set last_read = sent.id where id_group = gid and id_user = auth.uid();
  return sent;
end $$;

create table public.reaction (
  id_message bigint not null references public.message (id) on delete cascade,
  id_user uuid not null default auth.uid() references public.users (id) on delete cascade,
  content text not null check (char_length(content) <= 60000),
  primary key (id_message, id_user)
);

-- ---------------------------------------------------------------- notifications
create table public.notification (
  id bigint generated always as identity primary key,
  id_user uuid not null references public.users (id) on delete cascade,
  id_actor uuid not null references public.users (id) on delete cascade,
  id_group uuid references public."group" (id) on delete cascade,
  kind text not null check (kind in ('friend_request', 'friend_accepted', 'group_added')),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notification_user_idx on public.notification (id_user, id desc);

create or replace function public.notify_relation() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    delete from public.notification where kind = 'friend_request' and
      ((id_user = old.id_other_user and id_actor = old.id_user) or (id_user = old.id_user and id_actor = old.id_other_user));
    return old;
  end if;
  if new.state_relation = 0 then
    insert into public.notification (id_user, id_actor, kind) values (new.id_other_user, new.id_user, 'friend_request');
  elsif tg_op = 'INSERT' or old.state_relation = 0 then
    delete from public.notification where kind = 'friend_request' and id_user = new.id_other_user and id_actor = new.id_user;
    insert into public.notification (id_user, id_actor, kind) values (new.id_user, new.id_other_user, 'friend_accepted');
  end if;
  return new;
end $$;
create or replace trigger notify_relation after insert or update or delete on public.user_relation
  for each row execute function public.notify_relation();

create or replace function public.notify_member() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and auth.uid() <> new.id_user
    and not (select is_direct from public."group" where id = new.id_group) then
    insert into public.notification (id_user, id_actor, id_group, kind) values (new.id_user, auth.uid(), new.id_group, 'group_added');
  end if;
  return new;
end $$;
create or replace trigger notify_member after insert on public.user_group
  for each row execute function public.notify_member();

-- ---------------------------------------------------------------- lists
create or replace function public.my_conversations()
  returns table (id uuid, name text, creator uuid, is_direct boolean, ttl integer, members uuid[],
    unread bigint, last_read bigint, last_id bigint, last_user uuid, last_content text, last_at timestamptz)
  language plpgsql volatile security definer set search_path = '' as $$
begin
  perform public.require_session();
  -- The clean-up needs no scheduler: every reader does a part of it.
  delete from public.message m where m.expires_at <= now();
  delete from public.attachment a where a.id_message is null and a.created_at < now() - interval '1 day';

  return query
  select g.id, g.group_name, g.id_user_creator, g.is_direct, g.message_ttl,
    array(select x.id_user from public.user_group x where x.id_group = g.id order by x.id),
    (select count(*) from public.message m where m.id_group = g.id and m.id > me.last_read and m.id_user <> me.id_user and m.content is not null),
    me.last_read, l.id, l.id_user, l.content, l.created_at
  from public.user_group me
  join public."group" g on g.id = me.id_group
  left join lateral (select * from public.message m where m.id_group = g.id order by m.id desc limit 1) l on true
  where me.id_user = auth.uid()
  order by coalesce(l.created_at, g.created_at) desc;
end $$;

-- Which of these stored files does no message need any more?
create or replace function public.unused_files(ids uuid[]) returns setof uuid
  language sql stable security definer set search_path = '' as $$
  select f from unnest(ids) f where not exists (select 1 from public.attachment a where a.id = f);
$$;

-- ---------------------------------------------------------------- account
create or replace function public.my_sessions()
  returns table (id uuid, created_at timestamptz, last_used timestamptz, user_agent text, is_current boolean)
  language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_session();
  return query select s.id, s.created_at, coalesce(s.refreshed_at at time zone 'utc', s.updated_at, s.created_at), s.user_agent,
      s.id::text = auth.jwt() ->> 'session_id'
    from auth.sessions s where s.user_id = auth.uid() order by 3 desc;
end $$;

create or replace function public.end_session(sid uuid) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_session();
  delete from auth.sessions where id = sid and user_id = auth.uid();
end $$;

create or replace function public.check_my_password(candidate text) returns boolean
  language sql volatile security definer set search_path = '' as $$
  select coalesce((select encrypted_password = extensions.crypt(candidate, encrypted_password)
    from auth.users where id = auth.uid() and encrypted_password <> ''), false);
$$;

create or replace function public.delete_my_account() returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_session();
  -- Groups survive: the oldest other member becomes the owner.
  update public."group" g set id_user_creator = heir.id_user
    from (select distinct on (id_group) id_group, id_user from public.user_group
          where id_user <> auth.uid() order by id_group, id) heir
    where g.id_user_creator = auth.uid() and not g.is_direct and heir.id_group = g.id;
  delete from public."group" where is_direct and id in (select id_group from public.user_group where id_user = auth.uid());
  delete from auth.users where id = auth.uid();
end $$;

-- ---------------------------------------------------------------- rules of the new tables
alter table public.user_backup enable row level security;
alter table public.attachment enable row level security;
alter table public.reaction enable row level security;
alter table public.notification enable row level security;

create policy backup_read on public.user_backup for select to authenticated using (id_user = auth.uid());
create policy attachment_read on public.attachment for select to authenticated using (public.is_group_member(id_group));
create policy attachment_add on public.attachment for insert to authenticated
  with check (id_user = auth.uid() and id_message is null and public.is_group_member(id_group));
create policy attachment_remove on public.attachment for delete to authenticated using (id_user = auth.uid());
create policy reaction_read on public.reaction for select to authenticated
  using (exists (select 1 from public.message m where m.id = id_message));
create policy reaction_add on public.reaction for insert to authenticated
  with check (id_user = auth.uid() and exists (select 1 from public.message m where m.id = id_message and m.content is not null));
create policy reaction_change on public.reaction for update to authenticated
  using (id_user = auth.uid()) with check (id_user = auth.uid());
create policy reaction_remove on public.reaction for delete to authenticated using (id_user = auth.uid());
create policy notification_read on public.notification for select to authenticated using (id_user = auth.uid());
create policy notification_mark on public.notification for update to authenticated
  using (id_user = auth.uid()) with check (id_user = auth.uid());

revoke all on public.user_backup, public.attachment, public.reaction, public.notification from anon, authenticated;
grant select on public.user_backup, public.attachment, public.reaction, public.notification to authenticated;
grant insert (id_group, size), delete on public.attachment to authenticated;
grant insert (id_message, content), update (id_message, content), delete on public.reaction to authenticated;
grant update (read_at) on public.notification to authenticated;
grant all on public.user_backup, public.attachment, public.reaction, public.notification to service_role;
-- The key only changes together with its backup.
revoke update on public.users from authenticated;
grant update (user_pseudo, user_profile_picture) on public.users to authenticated;

do $$
declare name text;
begin
  foreach name in array array['users', 'group', 'user_group', 'message', 'user_relation',
    'user_backup', 'attachment', 'reaction', 'notification'] loop
    execute format('create policy second_step on public.%I as restrictive for all to authenticated
      using (public.session_ok()) with check (public.session_ok())', name);
  end loop;
  -- Functions are callable by everybody by default.
  for name in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef loop
    execute format('revoke execute on function %s from public, anon', name);
    execute format('grant execute on function %s to authenticated', name);
  end loop;
end $$;
grant execute on function public.is_name_free(text) to anon;
grant execute on function public.create_user() to supabase_auth_admin;
