-- 0 disables enforcement. Raise only after full Play availability.
-- A pre-release server can already expose this RPC. Preserve its configured minimum.
do $bootstrap$
begin
if to_regprocedure('public.minimum_android_build()') is null then
create function public.minimum_android_build() returns integer
language sql stable security invoker set search_path = pg_catalog
as $$ select 0 $$;
end if;
end $bootstrap$;
revoke all on function public.minimum_android_build() from public;
grant execute on function public.minimum_android_build() to anon, authenticated;

-- Compatibility check only. A build header is not proof of identity.
-- Check the session role also inside security-definer tracking RPCs.
create function public.require_tracking_build() returns trigger
language plpgsql security invoker set search_path = pg_catalog as $$
declare
  minimum integer;
  build text;
begin
  if current_user = 'authenticated' or current_setting('role',true) = 'authenticated' then
    minimum := public.minimum_android_build();
    if minimum > 0 then
      build := nullif(current_setting('request.headers',true),'')::jsonb ->> 'x-luxtra-build';
      if coalesce(build,'') !~ '^[1-9][0-9]{0,9}$' then
        raise exception 'UPDATE_REQUIRED' using errcode='42501';
      end if;
      if build::bigint not between minimum and 2100000000 then
        raise exception 'UPDATE_REQUIRED' using errcode='42501';
      end if;
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
revoke all on function public.require_tracking_build() from public,anon,authenticated,service_role;

do $$
declare t text;
begin
  foreach t in array array['tasks','subscriptions','tracking_history','custom_categories','tracking_resets'] loop
    execute format('create trigger require_tracking_build before insert or update or delete on public.%I
      for each row execute function public.require_tracking_build()',t);
  end loop;
end $$;
