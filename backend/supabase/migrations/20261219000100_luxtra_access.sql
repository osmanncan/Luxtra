-- Luxtra role contract. Apply only after the Android task editor stops writing is_completed.
-- Keep object resolution predictable for existing SQL bodies with unqualified table names.
revoke create on schema public from public, anon, authenticated;
do $$
declare
  f regprocedure;
begin
  foreach f in array array[
    'public.enforce_tracking_plan()'::regprocedure,
    'public.apply_category_changes(uuid,jsonb,text,jsonb)'::regprocedure,
    'public.sync_custom_categories(uuid,jsonb,text,jsonb)'::regprocedure,
    'public.sync_tracking_preferences(uuid,jsonb,text,jsonb)'::regprocedure,
    'public.reset_tracking_for_owner(uuid)'::regprocedure,
    'public.reset_tracking_data()'::regprocedure,
    'public.complete_tracking_task(uuid,text,boolean)'::regprocedure,
    'public.record_subscription_payment(uuid,text)'::regprocedure,
    'public.reserve_ai_question(uuid,text)'::regprocedure,
    'public.refund_ai_question(uuid,text)'::regprocedure,
    'public.apply_premium_event(uuid,boolean,timestamptz,bigint,text)'::regprocedure
  ] loop
    execute format('alter function %s set search_path = pg_catalog, public, pg_temp', f);
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
  end loop;
end $$;

grant execute on function public.sync_custom_categories(uuid,jsonb,text,jsonb),
  public.sync_tracking_preferences(uuid,jsonb,text,jsonb), public.reset_tracking_for_owner(uuid),
  public.reset_tracking_data(), public.complete_tracking_task(uuid,text,boolean),
  public.record_subscription_payment(uuid,text) to authenticated;
grant execute on function public.reserve_ai_question(uuid,text),
  public.refund_ai_question(uuid,text),
  public.apply_premium_event(uuid,boolean,timestamptz,bigint,text) to service_role;

-- Remove default grants (including TRUNCATE) before granting the Android API surface.
revoke all on public.subscriptions, public.tasks, public.tracking_history,
  public.premium_access, public.ai_monthly_usage, public.custom_categories,
  public.tracking_resets from public, anon, authenticated;

grant select, delete on public.tasks, public.subscriptions to authenticated;
grant insert (id,user_id,name,amount,currency,billing_cycle,next_billing_date,category,
  icon,description,is_paid,paid_date,reminder_days,reminder_months,reminder_date,anchor_day),
  update (name,amount,description,category,billing_cycle,next_billing_date,
    anchor_day,reminder_days,reminder_months,reminder_date)
  on public.subscriptions to authenticated;
grant insert (id,user_id,title,due_date,is_completed,priority,is_recurring,recurring_months,
  reminder_days,reminder_months,reminder_date,anchor_day),
  update (title,due_date,priority,is_recurring,recurring_months,
    reminder_days,reminder_months,reminder_date,anchor_day)
  on public.tasks to authenticated;
grant select on public.tracking_history to authenticated;
grant select (user_id,active,expires_at) on public.premium_access to authenticated;
-- The AI Edge Function reads counts. Only its RPCs change them.
grant select on public.ai_monthly_usage, public.premium_access to service_role;

-- New rows start open. Keep accepting the explicit default fields from older clients.
create policy luxtra_new_payment on public.subscriptions as restrictive
  for insert to authenticated with check (is_paid is false and paid_date is null);
create policy luxtra_new_task on public.tasks as restrictive
  for insert to authenticated with check (is_completed is false);

-- Restrictive policies remain an ownership boundary alongside permissive policies.
do $$
declare
  t text;
begin
  foreach t in array array['subscriptions','tasks','tracking_history','premium_access',
                           'ai_monthly_usage','custom_categories','tracking_resets'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('create policy luxtra_owner on public.%I as restrictive for all to authenticated
      using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',t);
  end loop;
end $$;

-- Scope to this bucket only. Supabase manages RLS on storage.objects.
update storage.buckets set public=false, file_size_limit=2097152,
  allowed_mime_types=array['image/jpeg','image/png','image/webp'] where id='avatars';
create policy luxtra_private_avatars on storage.objects as restrictive for all to anon, authenticated
  using (bucket_id <> 'avatars' or
    (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id <> 'avatars' or
    (storage.foldername(name))[1] = (select auth.uid())::text);
