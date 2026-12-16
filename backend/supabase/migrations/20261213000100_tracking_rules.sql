create policy avatar_owner_delete on storage.objects for delete to authenticated
using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);

create index if not exists tracking_history_cursor on public.tracking_history(user_id,completed_at desc,id desc);
create index if not exists tracking_history_month on public.tracking_history(user_id,kind,due_date);

-- Serialize additions per account. Completed tasks do not occupy a slot.
create or replace function public.enforce_tracking_plan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is distinct from new.user_id then return new; end if;
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,0));
  if exists(select 1 from premium_access where user_id=new.user_id and active and
     (expires_at is null or expires_at>now())) then return new; end if;
  if tg_table_name='subscriptions' then
    if (select count(*) from subscriptions where user_id=new.user_id)>=10 then
      raise exception 'LIMIT_REACHED';
    end if;
  else
    if new.is_recurring and (tg_op='INSERT' or not coalesce(old.is_recurring,false)) then
      raise exception 'LIMIT_REACHED';
    end if;
    if not new.is_completed and (tg_op='INSERT' or old.is_completed)
       and (select count(*) from tasks where user_id=new.user_id and not is_completed)>=10 then
      raise exception 'LIMIT_REACHED';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.enforce_tracking_plan() from public;
create trigger subscriptions_plan before insert on public.subscriptions
for each row execute function public.enforce_tracking_plan();
create trigger tasks_plan before insert or update of is_completed,is_recurring on public.tasks
for each row execute function public.enforce_tracking_plan();

alter function public.record_subscription_payment(uuid,text) set timezone to 'UTC';
alter function public.complete_tracking_task(uuid,text,boolean) set timezone to 'UTC';
