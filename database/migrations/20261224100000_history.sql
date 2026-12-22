-- Old notifications go to a history instead of being lost.
alter table public.notification add column archived_at timestamptz;
drop index if exists public.notification_user_idx;
create index notification_user_idx on public.notification (id_user, (archived_at is not null), id desc);
grant update (archived_at) on public.notification to authenticated;

create or replace function public.tidy_notifications() returns void
  language sql volatile security definer set search_path = '' as $$
  update public.notification set archived_at = now()
    where id_user = auth.uid() and archived_at is null and read_at < now() - interval '7 days' and kind <> 'friend_request';
  delete from public.notification where id_user = auth.uid() and archived_at < now() - interval '1 year';
$$;
revoke execute on function public.tidy_notifications() from public;

create or replace function public.my_conversations()
  returns table (id uuid, name text, about text, emoji text, tint smallint, picture text,
    creator uuid, is_direct boolean, ttl integer, members uuid[], admins uuid[],
    unread bigint, last_read bigint, last_id bigint, last_user uuid, last_content text, last_at timestamptz)
  language plpgsql volatile security definer set search_path = '' as $$
begin
  perform public.require_session();
  -- The clean-up needs no scheduler: every reader does a part of it.
  delete from public.message m where m.expires_at <= now();
  delete from public.attachment a where a.id_message is null and a.created_at < now() - interval '1 day';
  perform public.tidy_notifications();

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
