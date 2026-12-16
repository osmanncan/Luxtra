-- Apply after the existing tracking schema. No user-controlled metadata is trusted for entitlements.
alter table public.subscriptions add column if not exists description text;
alter table public.subscriptions add column if not exists paid_date timestamptz;
alter table public.subscriptions add column if not exists reminder_months integer;
alter table public.subscriptions add column if not exists anchor_day integer;
alter table public.tasks add column if not exists reminder_months integer;
alter table public.tasks add column if not exists anchor_day integer;

create table if not exists public.tracking_history (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
  record_id uuid not null, kind text not null check (kind in ('payment','task')),
  title text not null, amount numeric, currency text, due_date timestamptz not null,
  completed_at timestamptz not null default now()
);
alter table public.tracking_history enable row level security;
create policy tracking_history_read on public.tracking_history for select to authenticated using (user_id = auth.uid());
grant select on public.tracking_history to authenticated;
revoke insert, update, delete on public.tracking_history from anon, authenticated;

create table if not exists public.premium_access (
 user_id uuid primary key references auth.users on delete cascade,
 active boolean not null default false, expires_at timestamptz,
 event_timestamp bigint not null default 0, event_id text
);
alter table public.premium_access enable row level security;
create policy premium_access_read on public.premium_access for select to authenticated using (user_id = auth.uid());
grant select on public.premium_access to authenticated;
revoke insert, update, delete on public.premium_access from anon, authenticated;

create table if not exists public.ai_monthly_usage (
 user_id uuid references auth.users on delete cascade, month text not null, used integer not null default 0 check (used >= 0),
 primary key(user_id, month)
);
alter table public.ai_monthly_usage enable row level security;
create policy ai_usage_read on public.ai_monthly_usage for select to authenticated using (user_id = auth.uid());
grant select on public.ai_monthly_usage to authenticated;
revoke insert, update, delete on public.ai_monthly_usage from anon, authenticated;

create or replace function public.reserve_ai_question(p_user uuid, p_month text) returns integer
language plpgsql security definer set search_path = public as $$
declare result integer;
begin
 insert into ai_monthly_usage(user_id, month, used) values(p_user,p_month,1)
 on conflict(user_id,month) do update set used = ai_monthly_usage.used + 1 where ai_monthly_usage.used < 3
 returning used into result;
 return coalesce(result,-1);
end $$;
create or replace function public.refund_ai_question(p_user uuid, p_month text) returns void
language sql security definer set search_path = public as $$
 update ai_monthly_usage set used = greatest(0,used-1) where user_id=p_user and month=p_month;
$$;
revoke all on function public.reserve_ai_question(uuid,text), public.refund_ai_question(uuid,text) from public, anon, authenticated;
grant execute on function public.reserve_ai_question(uuid,text), public.refund_ai_question(uuid,text) to service_role;

create or replace function public.apply_premium_event(p_user uuid, p_active boolean, p_expires timestamptz, p_timestamp bigint, p_event text) returns void
language plpgsql security definer set search_path = public as $$
begin
 insert into premium_access(user_id,active,expires_at,event_timestamp,event_id) values(p_user,p_active,p_expires,p_timestamp,p_event)
 on conflict(user_id) do update set active=excluded.active, expires_at=excluded.expires_at,event_timestamp=excluded.event_timestamp,event_id=excluded.event_id
 where premium_access.event_timestamp < excluded.event_timestamp;
 -- app_metadata is only a UI hint. API authorization reads premium_access directly.
 update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || jsonb_build_object('is_pro',
 exists(select 1 from premium_access where user_id=p_user and active and (expires_at is null or expires_at>now()))) where id=p_user;
end $$;
revoke all on function public.apply_premium_event(uuid,boolean,timestamptz,bigint,text) from public, anon, authenticated;
grant execute on function public.apply_premium_event(uuid,boolean,timestamptz,bigint,text) to service_role;

create or replace function public.record_subscription_payment(subscription_id uuid, expected_date text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s subscriptions%rowtype; next_month timestamptz; next_date timestamptz; anchor integer;
begin
 select * into s from subscriptions where id=subscription_id and user_id=auth.uid() for update;
 if not found then raise exception 'NOT_FOUND'; end if;
 if s.next_billing_date::timestamptz is distinct from expected_date::timestamptz then raise exception 'STALE_RECORD'; end if;
 anchor := coalesce(s.anchor_day,extract(day from s.next_billing_date::timestamptz)::integer);
 next_month := date_trunc('month',s.next_billing_date::timestamptz) + case when s.billing_cycle='yearly' then interval '12 months' else interval '1 month' end;
 next_date := next_month + (least(anchor,extract(day from next_month+interval '1 month - 1 day')::integer)-1)*interval '1 day' + interval '12 hours';
 insert into tracking_history(user_id,record_id,kind,title,amount,currency,due_date) values(auth.uid(),s.id,'payment',s.name,s.amount,s.currency,s.next_billing_date::timestamptz);
 update subscriptions set next_billing_date=next_date,paid_date=now(),is_paid=false,reminder_date=null,anchor_day=anchor where id=s.id;
 return jsonb_build_object('next_billing_date',next_date,'paid_date',now());
end $$;

create or replace function public.complete_tracking_task(task_id uuid, expected_date text, expected_completed boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t tasks%rowtype; next_month timestamptz; next_date timestamptz; completed boolean; anchor integer;
begin
 select * into t from tasks where id=task_id and user_id=auth.uid() for update;
 if not found then raise exception 'NOT_FOUND'; end if;
 if t.due_date::timestamptz is distinct from expected_date::timestamptz or t.is_completed is distinct from expected_completed then raise exception 'STALE_RECORD'; end if;
 next_date:=t.due_date::timestamptz; completed:=not t.is_completed;
 if not t.is_completed then
  insert into tracking_history(user_id,record_id,kind,title,due_date) values(auth.uid(),t.id,'task',t.title,t.due_date::timestamptz);
  if t.is_recurring then
   anchor:=coalesce(t.anchor_day,extract(day from next_date)::integer);
   next_month:=date_trunc('month',next_date)+make_interval(months=>greatest(1,coalesce(t.recurring_months,1)));
   next_date:=next_month+(least(anchor,extract(day from next_month+interval '1 month - 1 day')::integer)-1)*interval '1 day'+interval '12 hours';
   completed:=false;
  end if;
 end if;
 update tasks set due_date=next_date,is_completed=completed,reminder_date=case when t.is_recurring then null else t.reminder_date end,anchor_day=coalesce(anchor,t.anchor_day) where id=t.id;
 return jsonb_build_object('due_date',next_date,'is_completed',completed,'reminder_date',case when t.is_recurring then null else t.reminder_date end);
end $$;
create or replace function public.reset_tracking_data() returns void
language plpgsql security definer set search_path = public as $$
begin
 if auth.uid() is null then raise exception 'UNAUTHORIZED'; end if;
 delete from tracking_history where user_id=auth.uid();
 delete from subscriptions where user_id=auth.uid();
 delete from tasks where user_id=auth.uid();
end $$;
revoke all on function public.record_subscription_payment(uuid,text),public.complete_tracking_task(uuid,text,boolean),public.reset_tracking_data() from public,anon;
grant execute on function public.record_subscription_payment(uuid,text),public.complete_tracking_task(uuid,text,boolean),public.reset_tracking_data() to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('avatars','avatars',false,2097152,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy avatar_owner_read on storage.objects for select to authenticated using(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy avatar_owner_insert on storage.objects for insert to authenticated with check(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy avatar_owner_update on storage.objects for update to authenticated using(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
