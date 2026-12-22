-- Co-admins of a group, and notifications that can be removed.
--
-- Owner:    everything, and the only one who names co-admins or deletes the group.
-- Co-admin: adds members, and removes those who are not admins themselves.

alter table public.user_group add column if not exists is_admin boolean not null default false;

create or replace function public.is_group_admin(gid uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public."group" g join public.user_group m on m.id_group = g.id
    where g.id = gid and not g.is_direct and m.id_user = auth.uid() and (m.is_admin or g.id_user_creator = auth.uid()));
$$;

-- Members leave by themselves, except the owner, who deletes the group instead.
create or replace function public.can_remove(gid uuid, person uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public."group" g join public.user_group m on m.id_group = g.id
    where g.id = gid and not g.is_direct and m.id_user = person and person <> g.id_user_creator
      and (person = auth.uid() or g.id_user_creator = auth.uid() or (not m.is_admin and public.is_group_admin(gid))));
$$;

drop policy user_group_leave on public.user_group;
create policy user_group_leave on public.user_group for delete to authenticated
  using (public.can_remove(id_group, id_user));

create or replace function public.add_member(gid uuid, person uuid) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_session();
  if not public.is_group_admin(gid) or not public.is_friend(person)
    or (select count(*) from public.user_group where id_group = gid) >= 50
  then raise exception 'not_allowed' using errcode = '42501'; end if;
  insert into public.user_group (id_group, id_user, last_read)
    select gid, person, coalesce(max(id), 0) from public.message where id_group = gid
    on conflict (id_group, id_user) do nothing;
end $$;

-- ---------------------------------------------------------------- notifications
alter table public.notification drop constraint notification_kind_check;
alter table public.notification add constraint notification_kind_check
  check (kind in ('friend_request', 'friend_accepted', 'group_added', 'admin_added'));
create policy notification_remove on public.notification for delete to authenticated using (id_user = auth.uid());
grant delete on public.notification to authenticated;

create or replace function public.set_admin(gid uuid, person uuid, enabled boolean) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_session();
  if person = auth.uid() or enabled is null
    or not exists (select 1 from public."group" where id = gid and id_user_creator = auth.uid() and not is_direct)
  then raise exception 'not_allowed' using errcode = '42501'; end if;
  update public.user_group set is_admin = enabled where id_group = gid and id_user = person and is_admin <> enabled;
  if not found then return; end if;
  delete from public.notification where kind = 'admin_added' and id_group = gid and id_user = person;
  if enabled then
    insert into public.notification (id_user, id_actor, id_group, kind) values (person, auth.uid(), gid, 'admin_added');
  end if;
end $$;

-- ---------------------------------------------------------------- lists
drop function public.my_conversations();
create function public.my_conversations()
  returns table (id uuid, name text, creator uuid, is_direct boolean, ttl integer, members uuid[], admins uuid[],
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
    array(select x.id_user from public.user_group x where x.id_group = g.id and x.is_admin order by x.id),
    (select count(*) from public.message m where m.id_group = g.id and m.id > me.last_read and m.id_user <> me.id_user and m.content is not null),
    me.last_read, l.id, l.id_user, l.content, l.created_at
  from public.user_group me
  join public."group" g on g.id = me.id_group
  left join lateral (select * from public.message m where m.id_group = g.id order by m.id desc limit 1) l on true
  where me.id_user = auth.uid()
  order by coalesce(l.created_at, g.created_at) desc;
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
  delete from auth.users where id = auth.uid();
end $$;

do $$
declare name text;
begin
  foreach name in array array['is_group_admin(uuid)', 'can_remove(uuid,uuid)', 'set_admin(uuid,uuid,boolean)', 'my_conversations()'] loop
    execute format('revoke execute on function public.%s from public, anon', name);
    execute format('grant execute on function public.%s to authenticated', name);
  end loop;
end $$;
