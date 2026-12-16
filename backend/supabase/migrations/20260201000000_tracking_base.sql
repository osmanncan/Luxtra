-- Baseline for clean installations. Existing installations must reconcile
-- their bootstrap schema before applying historical migrations.
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  amount numeric not null check (amount > 0),
  currency text not null,
  billing_cycle text not null check (billing_cycle in ('monthly','yearly')),
  next_billing_date timestamptz not null,
  category text not null default 'General',
  icon text,
  is_paid boolean not null default false,
  reminder_date timestamptz
);
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  due_date timestamptz not null,
  is_completed boolean not null default false,
  priority text not null default 'medium',
  reminder_date timestamptz
);
create index if not exists subscriptions_owner on public.subscriptions(user_id);
create index if not exists tasks_owner on public.tasks(user_id);
alter table public.subscriptions enable row level security;
alter table public.tasks enable row level security;
revoke all on public.subscriptions, public.tasks from anon, authenticated;
grant select, insert, update, delete on public.subscriptions, public.tasks to authenticated;
create policy own_subscriptions on public.subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_tasks on public.tasks for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
