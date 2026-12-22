-- Groups with a face of their own, notifications for every interaction, and
-- members who are not friends.

-- ---------------------------------------------------------------- groups
alter table public."group" add column if not exists about text not null default '' check (char_length(about) <= 200);
alter table public."group" add column if not exists emoji text not null default '' check (char_length(emoji) <= 12);
-- One of the six tints of a look. null: the colours of the look itself.
alter table public."group" add column if not exists tint smallint check (tint between 0 and 5);
alter table public."group" add column if not exists picture text not null default '';

-- Owner and co-admins.
create or replace function public.customize_group(gid uuid, new_name text, new_about text, new_emoji text, new_tint smallint) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_session();
  if not public.is_group_admin(gid) then raise exception 'not_allowed' using errcode = '42501'; end if;
  if char_length(trim(new_name)) not between 1 and 80 then raise exception 'bad_group'; end if;
  update public."group" set group_name = trim(new_name), about = trim(new_about), emoji = new_emoji, tint = new_tint where id = gid;
end $$;

create or replace function public.set_group_picture(gid uuid, has_picture boolean) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_session();
  if not public.is_group_admin(gid) then raise exception 'not_allowed' using errcode = '42501'; end if;
  update public."group" set picture = case when has_picture
    then '/api/groups/' || gid || '?v=' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint else '' end where id = gid;
end $$;

-- Anybody who has finished their sign-up can be added. Writing to one person still needs a friend.
create or replace function public.has_key(person uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.users where id = person and public_key is not null);
$$;

create or replace function public.create_group(name text, members uuid[]) returns uuid
  language plpgsql security definer set search_path = '' as $$
declare gid uuid; member uuid;
begin
  perform public.require_session();
  if char_length(trim(name)) not between 1 and 80 or cardinality(members) not between 1 and 49 then raise exception 'bad_group'; end if;
  foreach member in array members loop
    if not public.has_key(member) then raise exception 'unknown_person'; end if;
  end loop;
  insert into public."group" (group_name, id_user_creator) values (trim(name), auth.uid()) returning id into gid;
  insert into public.user_group (id_group, id_user) select distinct gid, m from unnest(array_append(members, auth.uid())) m;
  return gid;
end $$;

create or replace function public.add_member(gid uuid, person uuid) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_session();
  if not public.is_group_admin(gid) or not public.has_key(person)
    or (select count(*) from public.user_group where id_group = gid) >= 50
  then raise exception 'not_allowed' using errcode = '42501'; end if;
  insert into public.user_group (id_group, id_user, last_read)
    select gid, person, coalesce(max(id), 0) from public.message where id_group = gid
    on conflict (id_group, id_user) do nothing;
end $$;

-- ---------------------------------------------------------------- notifications
alter table public.notification add column if not exists id_message bigint references public.message (id) on delete cascade;
-- The name of a group that this person can no longer see.
alter table public.notification add column if not exists detail text;
create index if not exists notification_message_idx on public.notification (id_message);
alter table public.notification drop constraint notification_kind_check;
alter table public.notification add constraint notification_kind_check check (kind in (
  'friend_request', 'friend_accepted', 'group_added', 'admin_added', 'reply', 'reaction', 'group_removed', 'group_deleted'));

create or replace function public.notify_reaction() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    delete from public.notification where kind = 'reaction' and id_message = old.id_message and id_actor = old.id_user;
    return old;
  end if;
  insert into public.notification (id_user, id_actor, id_group, id_message, kind)
    select m.id_user, new.id_user, m.id_group, m.id, 'reaction' from public.message m
    where m.id = new.id_message and m.id_user <> new.id_user and public.is_member_of(m.id_group, m.id_user);
  return new;
end $$;

create or replace function public.is_member_of(gid uuid, person uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_group where id_group = gid and id_user = person);
$$;
create or replace trigger notify_reaction after insert or delete on public.reaction
  for each row execute function public.notify_reaction();

-- The server cannot see which message is answered: the browser only names the
-- person to notify. Somebody who is not in the conversation is ignored.
drop function public.send_message(uuid, text, uuid);
create function public.send_message(gid uuid, body text, file uuid default null, answers uuid default null) returns public.message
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
  if answers <> auth.uid() and public.is_member_of(gid, answers) then
    insert into public.notification (id_user, id_actor, id_group, id_message, kind) values (answers, auth.uid(), gid, sent.id, 'reply');
  end if;
  update public.user_group set last_read = sent.id where id_group = gid and id_user = auth.uid();
  return sent;
end $$;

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
      delete from public.notification where id_message = new.id;
    end if;
  end if;
  return new;
end $$;

create or replace function public.notify_removed() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then
    delete from public.notification where id_user = old.id_user and id_group = old.id_group;
    -- A deleted group is already gone here: notify_deleted_group() did the work.
    insert into public.notification (id_user, id_actor, kind, detail)
      select old.id_user, auth.uid(), 'group_removed', g.group_name from public."group" g
      where g.id = old.id_group and not g.is_direct and old.id_user <> auth.uid();
  end if;
  return old;
end $$;
create or replace trigger notify_removed after delete on public.user_group
  for each row execute function public.notify_removed();

create or replace function public.notify_deleted_group() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not old.is_direct then
    insert into public.notification (id_user, id_actor, kind, detail)
      select m.id_user, auth.uid(), 'group_deleted', old.group_name from public.user_group m
      where m.id_group = old.id and m.id_user <> auth.uid();
  end if;
  return old;
end $$;
create or replace trigger notify_deleted_group before delete on public."group"
  for each row execute function public.notify_deleted_group();

-- ---------------------------------------------------------------- lists
drop function public.my_conversations();
create function public.my_conversations()
  returns table (id uuid, name text, about text, emoji text, tint smallint, picture text,
    creator uuid, is_direct boolean, ttl integer, members uuid[], admins uuid[],
    unread bigint, last_read bigint, last_id bigint, last_user uuid, last_content text, last_at timestamptz)
  language plpgsql volatile security definer set search_path = '' as $$
begin
  perform public.require_session();
  -- The clean-up needs no scheduler: every reader does a part of it.
  delete from public.message m where m.expires_at <= now();
  delete from public.attachment a where a.id_message is null and a.created_at < now() - interval '1 day';
  delete from public.notification n where n.id_user = auth.uid() and n.read_at < now() - interval '60 days';

  return query
  select g.id, g.group_name, g.about, g.emoji, g.tint, g.picture, g.id_user_creator, g.is_direct, g.message_ttl,
    array(select x.id_user from public.user_group x where x.id_group = g.id order by x.id),
    array(select x.id_user from public.user_group x where x.id_group = g.id and x.is_admin order by x.id),
    (select count(*) from public.message m where m.id_group = g.id and m.id > me.last_read and m.id_user <> me.id_user and m.content is not null),
    me.last_read, l.id, l.id_user, l.content, l.created_at
  from public.user_group me
  join public."group" g on g.id = me.id_group
  left join lateral (select * from public.message m where m.id_group = g.id order by m.id desc limit 1) l on true
  where me.id_user = auth.uid()
  order by coalesce(l.created_at, g.created_at) desc;
end $$;

-- ---------------------------------------------------------------- pictures
-- Only our own pictures and those of the sign-in services: another address
-- would let somebody see who opens the page.
create or replace function public.check_picture() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if new.user_profile_picture !~ '^https://(avatars\.githubusercontent\.com|lh3\.googleusercontent\.com|media\.licdn\.com|platform-lookaside\.fbsbx\.com)/'
    and new.user_profile_picture not like '/api/avatar?id=' || new.id || '&v=%'
  then new.user_profile_picture := ''; end if;
  return new;
end $$;
create or replace trigger check_picture before insert or update of user_profile_picture on public.users
  for each row execute function public.check_picture();

do $$
declare name text;
begin
  for name in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef loop
    execute format('revoke execute on function %s from public, anon', name);
  end loop;
  foreach name in array array['customize_group(uuid,text,text,text,smallint)', 'set_group_picture(uuid,boolean)', 'create_group(text,uuid[])',
    'add_member(uuid,uuid)', 'send_message(uuid,text,uuid,uuid)', 'my_conversations()'] loop
    execute format('grant execute on function public.%s to authenticated', name);
  end loop;
end $$;
-- Helpers that nobody needs to call from outside.
revoke execute on function public.has_key(uuid), public.is_member_of(uuid, uuid) from authenticated;
grant execute on function public.is_name_free(text) to anon;
