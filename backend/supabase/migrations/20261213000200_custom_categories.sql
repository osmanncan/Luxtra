-- Deleted names remain as markers so older devices cannot restore a deleted category.
create table public.custom_categories (
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 128),
  emoji text,
  primary_color text,
  secondary_color text,
  primary key (user_id, name),
  check ((emoji is null and primary_color is null and secondary_color is null) or
         (emoji is not null and length(emoji) between 1 and 128 and
          primary_color is not null and primary_color ~ '^#[0-9a-fA-F]{6}$' and
          secondary_color is not null and secondary_color ~ '^#[0-9a-fA-F]{6}$'))
);
alter table public.custom_categories enable row level security;
revoke all on public.custom_categories from public, anon, authenticated;

create function public.sync_custom_categories(
  owner_id uuid, seed jsonb default '{}', category_name text default null,
  category_value jsonb default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare result jsonb;
begin
  if auth.uid() is null or owner_id is distinct from auth.uid() then
    raise exception 'SESSION_REQUIRED';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 1));
  insert into custom_categories(user_id,name,emoji,primary_color,secondary_color)
    select owner_id,key,value->>'emoji',value#>>'{colors,0}',value#>>'{colors,1}'
    from jsonb_each(seed)
    on conflict(user_id,name) do nothing;
  if category_name is not null then
    if category_value is null and exists (
      select 1 from subscriptions where user_id=owner_id and category=category_name
    ) then raise exception 'CATEGORY_IN_USE'; end if;
    insert into custom_categories(user_id,name,emoji,primary_color,secondary_color)
      values(owner_id,category_name,category_value->>'emoji',
             category_value#>>'{colors,0}',category_value#>>'{colors,1}')
      on conflict(user_id,name) do update set
        emoji=excluded.emoji, primary_color=excluded.primary_color, secondary_color=excluded.secondary_color
      where custom_categories.emoji is null or excluded.emoji is null;
    if not found then raise exception 'CATEGORY_EXISTS'; end if;
  end if;
  select jsonb_object_agg(name,jsonb_build_object('emoji',emoji,'colors',
    jsonb_build_array(primary_color,secondary_color))) into result
    from custom_categories where user_id=owner_id and emoji is not null;
  return coalesce(result,'{}'::jsonb);
end $$;
revoke all on function public.sync_custom_categories(uuid,jsonb,text,jsonb) from public,anon;
grant execute on function public.sync_custom_categories(uuid,jsonb,text,jsonb) to authenticated;
