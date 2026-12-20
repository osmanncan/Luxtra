-- Older editors include unchanged status fields in an ordinary PATCH.
-- Only the security-definer tracking RPCs may actually change those fields.
create function public.guard_legacy_tracking_status() returns trigger
language plpgsql security invoker set search_path = pg_catalog, pg_temp as $$
begin
  if current_user = 'authenticated' then
    if tg_table_name = 'tasks' then
      if new.is_completed is distinct from old.is_completed then
        raise exception 'USE_COMPLETE_TRACKING_TASK' using errcode='42501';
      end if;
    elsif new.is_paid is distinct from old.is_paid then
      raise exception 'USE_RECORD_SUBSCRIPTION_PAYMENT' using errcode='42501';
    end if;
  end if;
  return new;
end $$;

revoke all on function public.guard_legacy_tracking_status() from public, anon, authenticated, service_role;
create trigger guard_task_status before update of is_completed on public.tasks
  for each row execute function public.guard_legacy_tracking_status();
create trigger guard_subscription_status before update of is_paid on public.subscriptions
  for each row execute function public.guard_legacy_tracking_status();

-- Install guards before adding the compatibility grants. Existing owner RLS remains active.
grant update (is_completed) on public.tasks to authenticated;
grant update (is_paid, currency, icon) on public.subscriptions to authenticated;
