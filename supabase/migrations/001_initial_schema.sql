-- =========================================================================
-- AUREN FINANCE: COMPREHENSIVE PRODUCTION DATABASE SCHEMA & RLS POLICIES
-- Multi-Tenant Security: PostgreSQL Row Level Security (RLS) on all tables
-- =========================================================================

-- 1. EXTENSIONS
create extension if not exists "uuid-ossp";

-- 2. USER PROFILES
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  full_name text,
  username text unique,
  preferred_currency text default 'PHP',
  secondary_currency text default 'USD',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- 3. WALLETS (Cash, Banks, E-wallets, Savings)
create table if not exists public.wallets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  type text not null default 'e_wallet', -- 'cash', 'bank', 'e_wallet', 'savings', 'other'
  balance numeric(15, 2) not null default 0.00,
  currency text not null default 'PHP',
  is_archived boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.wallets enable row level security;

create policy "Users can view own wallets"
  on public.wallets for select
  using (auth.uid() = user_id);

create policy "Users can insert own wallets"
  on public.wallets for insert
  with check (auth.uid() = user_id);

create policy "Users can update own wallets"
  on public.wallets for update
  using (auth.uid() = user_id);

create policy "Users can delete own wallets"
  on public.wallets for delete
  using (auth.uid() = user_id);

create index if not exists idx_wallets_user on public.wallets(user_id);

-- 4. TRANSACTIONS (Income, Expense, Transfer)
create table if not exists public.transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  wallet_id uuid references public.wallets on delete cascade not null,
  type text not null, -- 'income', 'expense', 'transfer'
  amount numeric(15, 2) not null,
  currency text not null default 'PHP',
  category text not null,
  description text,
  date date not null default current_date,
  to_wallet_id uuid references public.wallets on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.transactions enable row level security;

create policy "Users can view own transactions"
  on public.transactions for select
  using (auth.uid() = user_id);

create policy "Users can insert own transactions"
  on public.transactions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own transactions"
  on public.transactions for update
  using (auth.uid() = user_id);

create policy "Users can delete own transactions"
  on public.transactions for delete
  using (auth.uid() = user_id);

create index if not exists idx_transactions_user_date on public.transactions(user_id, date desc);

-- 5. BUDGETS
create table if not exists public.budgets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  category text not null,
  amount_limit numeric(15, 2) not null,
  currency text not null default 'PHP',
  period text not null default 'monthly', -- 'weekly', 'monthly', 'yearly'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.budgets enable row level security;

create policy "Users can view own budgets"
  on public.budgets for select
  using (auth.uid() = user_id);

create policy "Users can insert own budgets"
  on public.budgets for insert
  with check (auth.uid() = user_id);

create policy "Users can update own budgets"
  on public.budgets for update
  using (auth.uid() = user_id);

create policy "Users can delete own budgets"
  on public.budgets for delete
  using (auth.uid() = user_id);

-- 6. SAVINGS GOALS
create table if not exists public.savings_goals (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  target_amount numeric(15, 2) not null,
  current_amount numeric(15, 2) not null default 0.00,
  currency text not null default 'PHP',
  target_date date,
  is_completed boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.savings_goals enable row level security;

create policy "Users can view own savings goals"
  on public.savings_goals for select
  using (auth.uid() = user_id);

create policy "Users can insert own savings goals"
  on public.savings_goals for insert
  with check (auth.uid() = user_id);

create policy "Users can update own savings goals"
  on public.savings_goals for update
  using (auth.uid() = user_id);

create policy "Users can delete own savings goals"
  on public.savings_goals for delete
  using (auth.uid() = user_id);

-- 7. BILLS & RECURRING PAYMENTS
create table if not exists public.bills (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  amount numeric(15, 2) not null,
  currency text not null default 'PHP',
  due_date date not null,
  recurrence text default 'monthly', -- 'weekly', 'monthly', 'yearly', 'once'
  category text not null default 'Utilities',
  is_paid boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.bills enable row level security;

create policy "Users can manage own bills"
  on public.bills for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 8. WORK JOBS & ATTENDANCE RECORDS
create table if not exists public.jobs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  employer_name text not null,
  job_title text not null,
  pay_type text not null default 'hourly', -- 'hourly', 'daily', 'monthly'
  rate numeric(15, 2) not null default 0.00,
  currency text not null default 'PHP',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.jobs enable row level security;

create policy "Users can manage own jobs"
  on public.jobs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.attendance_records (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  job_id uuid references public.jobs on delete cascade,
  date date not null default current_date,
  clock_in timestamp with time zone,
  clock_out timestamp with time zone,
  break_minutes integer default 0,
  total_hours numeric(6, 2) default 0.00,
  estimated_earnings numeric(15, 2) default 0.00,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.attendance_records enable row level security;

create policy "Users can manage own attendance"
  on public.attendance_records for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_attendance_user_date on public.attendance_records(user_id, date desc);

-- 9. AUTOMATIC TRIGGER FOR USER SIGNUP
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, username)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1))
  );
  return new;
end;
$$ language plpgsql security definer;

-- Drop trigger if exists and recreate cleanly
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
