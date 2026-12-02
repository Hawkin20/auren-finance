-- =========================================================================
-- AUREN FINANCE: MIGRATION 008 - SAVINGS & GOALS + CONTRIBUTION ENGINE
-- Non-destructive extension of savings_goals + contributions, milestones, history & trusted RPCs
-- =========================================================================

-- 1. EXTEND EXISTING SAVINGS_GOALS TABLE NON-DESTRUCTIVELY
alter table public.savings_goals
  add column if not exists description text,
  add column if not exists start_date date not null default current_date,
  add column if not exists status text not null default 'active'
    check (status in ('active', 'paused', 'completed', 'aborted')),
  add column if not exists savings_mode text not null default 'tracked'
    check (savings_mode in ('tracked', 'wallet_linked')),
  add column if not exists linked_wallet_id uuid references public.wallets on delete set null,
  add column if not exists updated_at timestamp with time zone default timezone('utc'::text, now()),
  add column if not exists completed_at timestamp with time zone,
  add column if not exists cancelled_at timestamp with time zone,
  add column if not exists cancellation_reason text,
  add column if not exists cancellation_notes text;

create index if not exists idx_savings_goals_user_status on public.savings_goals(user_id, status);

-- 2. CREATE SAVINGS_CONTRIBUTIONS TABLE
create table if not exists public.savings_contributions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  goal_id uuid references public.savings_goals on delete cascade not null,
  amount numeric(15, 2) not null check (amount > 0),
  currency text not null default 'PHP',
  contribution_date date not null default current_date,
  contribution_type text not null default 'manual'
    check (contribution_type in ('manual', 'scheduled', 'adjustment')),
  status text not null default 'completed'
    check (status in ('scheduled', 'completed', 'cancelled', 'reversed')),
  note text,
  wallet_transaction_id uuid references public.transactions on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.savings_contributions enable row level security;

create policy "Users can view own savings contributions"
  on public.savings_contributions for select
  using (auth.uid() = user_id);

create policy "Users can insert own savings contributions"
  on public.savings_contributions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own savings contributions"
  on public.savings_contributions for update
  using (auth.uid() = user_id);

create index if not exists idx_savings_contrib_user_date
  on public.savings_contributions(user_id, contribution_date desc);
create index if not exists idx_savings_contrib_goal_status
  on public.savings_contributions(goal_id, status);

-- 3. CREATE SAVINGS_GOAL_MILESTONES TABLE
create table if not exists public.savings_goal_milestones (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  goal_id uuid references public.savings_goals on delete cascade not null,
  milestone_percentage numeric(5, 2) not null,
  reached_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (goal_id, milestone_percentage)
);

alter table public.savings_goal_milestones enable row level security;

create policy "Users can manage own savings milestones"
  on public.savings_goal_milestones for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. CREATE SAVINGS_GOAL_HISTORY TABLE (AUDIT TRAIL)
create table if not exists public.savings_goal_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  goal_id uuid references public.savings_goals on delete cascade not null,
  previous_status text,
  new_status text not null,
  reason text,
  changed_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.savings_goal_history enable row level security;

create policy "Users can view own savings goal history"
  on public.savings_goal_history for select
  using (auth.uid() = user_id);

create policy "Users can insert own savings goal history"
  on public.savings_goal_history for insert
  with check (auth.uid() = user_id);

-- 5. TRUSTED RPC: RECORD SAVINGS CONTRIBUTION (ENFORCES DATE RULES & ATOMIC RECALC)
create or replace function public.record_savings_contribution(
  p_goal_id uuid,
  p_amount numeric,
  p_contribution_date date,
  p_note text default null,
  p_source_wallet_id uuid default null,
  p_client_today date default current_date
)
returns jsonb as $$
declare
  v_uid uuid := auth.uid();
  v_goal public.savings_goals%rowtype;
  v_today date := coalesce(p_client_today, (now() at time zone 'Asia/Manila')::date);
  v_type text;
  v_status text;
  v_contrib_id uuid;
  v_tx_id uuid;
  v_new_total numeric;
  v_pct numeric;
  v_m numeric;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Contribution amount must be greater than zero.';
  end if;

  select * into v_goal
  from public.savings_goals
  where id = p_goal_id and user_id = v_uid;

  if not found then
    raise exception 'Savings goal not found or access denied.';
  end if;

  if v_goal.status <> 'active' then
    raise exception 'Contributions are only allowed for active goals (current status: %).', v_goal.status;
  end if;

  -- Enforce strict calendar date rules
  if p_contribution_date < v_today then
    raise exception 'Past dates are locked and cannot receive ordinary new contributions.';
  elsif p_contribution_date = v_today then
    v_type := 'manual';
    v_status := 'completed';
  else
    v_type := 'scheduled';
    v_status := 'scheduled';
  end if;

  -- Optional Wallet-Linked Transfer when completed today
  if v_status = 'completed' and v_goal.savings_mode = 'wallet_linked' and p_source_wallet_id is not null then
    insert into public.transactions (user_id, wallet_id, type, amount, currency, category, description, date)
    values (
      v_uid,
      p_source_wallet_id,
      'expense',
      p_amount,
      v_goal.currency,
      'Savings Contribution',
      'Savings: ' || v_goal.name || coalesce(' — ' || p_note, ''),
      p_contribution_date
    )
    returning id into v_tx_id;

    update public.wallets
    set balance = balance - p_amount,
        updated_at = timezone('utc'::text, now())
    where id = p_source_wallet_id and user_id = v_uid;
  end if;

  insert into public.savings_contributions (
    user_id, goal_id, amount, currency, contribution_date, contribution_type, status, note, wallet_transaction_id
  )
  values (
    v_uid, p_goal_id, p_amount, v_goal.currency, p_contribution_date, v_type, v_status, p_note, v_tx_id
  )
  returning id into v_contrib_id;

  -- Recalculate actual accumulated savings from completed contributions only
  select coalesce(sum(amount), 0) into v_new_total
  from public.savings_contributions
  where goal_id = p_goal_id and user_id = v_uid and status = 'completed';

  update public.savings_goals
  set current_amount = v_new_total,
      is_completed = (v_new_total >= target_amount),
      updated_at = timezone('utc'::text, now())
  where id = p_goal_id;

  -- Check & record milestones (25, 50, 75, 100)
  if v_goal.target_amount > 0 then
    v_pct := (v_new_total / v_goal.target_amount) * 100;
    foreach v_m in array array[25, 50, 75, 100] loop
      if v_pct >= v_m then
        insert into public.savings_goal_milestones (user_id, goal_id, milestone_percentage, reached_at)
        values (v_uid, p_goal_id, v_m, timezone('utc'::text, now()))
        on conflict (goal_id, milestone_percentage) do nothing;
      end if;
    end loop;
  end if;

  return jsonb_build_object(
    'contribution_id', v_contrib_id,
    'status', v_status,
    'new_total', v_new_total
  );
end;
$$ language plpgsql security definer;

-- 6. TRUSTED RPC: GOAL LIFECYCLE TRANSITIONS (PAUSE / RESUME / COMPLETE / ABORT)
create or replace function public.update_savings_goal_status(
  p_goal_id uuid,
  p_new_status text,
  p_reason text default null,
  p_notes text default null
)
returns boolean as $$
declare
  v_uid uuid := auth.uid();
  v_goal public.savings_goals%rowtype;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;

  if p_new_status not in ('active', 'paused', 'completed', 'aborted') then
    raise exception 'Invalid goal status.';
  end if;

  select * into v_goal
  from public.savings_goals
  where id = p_goal_id and user_id = v_uid;

  if not found then
    raise exception 'Savings goal not found.';
  end if;

  if p_new_status = 'aborted' and (p_reason is null or length(trim(p_reason)) = 0) then
    raise exception 'A cancellation reason is required when aborting a goal.';
  end if;

  update public.savings_goals
  set status = p_new_status,
      is_completed = case when p_new_status = 'completed' then true else is_completed end,
      completed_at = case when p_new_status = 'completed' then timezone('utc'::text, now()) else completed_at end,
      cancelled_at = case when p_new_status = 'aborted' then timezone('utc'::text, now()) else cancelled_at end,
      cancellation_reason = case when p_new_status = 'aborted' then p_reason else cancellation_reason end,
      cancellation_notes = case when p_new_status = 'aborted' then p_notes else cancellation_notes end,
      updated_at = timezone('utc'::text, now())
  where id = p_goal_id;

  -- Cancel future scheduled contributions when aborted
  if p_new_status = 'aborted' then
    update public.savings_contributions
    set status = 'cancelled',
        updated_at = timezone('utc'::text, now())
    where goal_id = p_goal_id and user_id = v_uid and status = 'scheduled';
  end if;

  insert into public.savings_goal_history (user_id, goal_id, previous_status, new_status, reason)
  values (v_uid, p_goal_id, v_goal.status, p_new_status, coalesce(p_reason, p_notes));

  return true;
end;
$$ language plpgsql security definer;
