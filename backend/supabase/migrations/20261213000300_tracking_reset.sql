-- A reset invalidates old device seeds without retaining deleted category names.
create table public.tracking_resets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid()
);
alter table public.tracking_resets enable row level security;
revoke all on public.tracking_resets from public, anon, authenticated;

alter function public.sync_custom_categories(uuid,jsonb,text,jsonb)
  rename to apply_category_changes;
revoke execute on function public.apply_category_changes(uuid,jsonb,text,jsonb) from authenticated;

create function public.sync_tracking_preferences(
  owner_id uuid, seed jsonb default '{}', category_name text default null,
  category_value jsonb default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare marker uuid;
begin
  if auth.uid() is null or owner_id is distinct from auth.uid() then
    raise exception 'SESSION_REQUIRED';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 1));
  select revision into marker from tracking_resets where user_id=owner_id;
  return jsonb_build_object('revision',marker,'categories',apply_category_changes(
    owner_id,case when marker is null then seed else '{}'::jsonb end,category_name,category_value));
end $$;

-- Keep existing clients on the same reset boundary.
create function public.sync_custom_categories(
  owner_id uuid, seed jsonb default '{}', category_name text default null,
  category_value jsonb default null
) returns jsonb language sql security invoker set search_path = public as $$
  select sync_tracking_preferences(owner_id,seed,category_name,category_value)->'categories'
$$;

create function public.reset_tracking_for_owner(owner_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare marker uuid;
begin
  if auth.uid() is null or owner_id is distinct from auth.uid() then
    raise exception 'SESSION_REQUIRED';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 1));
  delete from tracking_history where user_id=owner_id;
  delete from subscriptions where user_id=owner_id;
  delete from tasks where user_id=owner_id;
  delete from custom_categories where user_id=owner_id;
  insert into tracking_resets(user_id) values(owner_id)
    on conflict(user_id) do update set revision=excluded.revision
    returning revision into marker;
  return marker;
end $$;

create or replace function public.reset_tracking_data() returns void
language plpgsql security invoker set search_path = public as $$
begin
  perform reset_tracking_for_owner(auth.uid());
end $$;
revoke all on function public.reset_tracking_for_owner(uuid),
  public.sync_custom_categories(uuid,jsonb,text,jsonb),
  public.sync_tracking_preferences(uuid,jsonb,text,jsonb) from public,anon;
grant execute on function public.reset_tracking_for_owner(uuid),
  public.sync_custom_categories(uuid,jsonb,text,jsonb),
  public.sync_tracking_preferences(uuid,jsonb,text,jsonb) to authenticated;
