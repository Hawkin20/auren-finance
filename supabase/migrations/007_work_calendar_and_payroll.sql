-- =========================================================================
-- AUREN FINANCE: MIGRATION 007 - WORK CALENDAR, ATTENDANCE & PAYROLL ENGINE
-- Non-destructive extension of jobs & attendance_records + audit & payroll
-- =========================================================================

-- 1. EXTEND JOBS TABLE
alter table public.jobs
  add column if not exists employment_type text default 'full_time',
  add column if not exists work_location text,
  add column if not exists start_date date,
  add column if not exists end_date date,
  add column if not exists is_active boolean not null default true,
  add column if not exists expected_hours_per_day numeric(4, 2) default 8.00,
  add column if not exists overtime_enabled boolean not null default true,
  add column if not exists overtime_multiplier numeric(4, 2) default 1.25,
  add column if not exists payroll_frequency text not null default 'semi_monthly',
  add column if not exists payout_days text default '10,25',
  add column if not exists allowances numeric(15, 2) default 0.00,
  add column if not exists deductions numeric(15, 2) default 0.00;

-- 2. EXTEND ATTENDANCE_RECORDS TABLE
alter table public.attendance_records
  add column if not exists status text not null default 'present',
  add column if not exists regular_hours numeric(6, 2) default 0.00,
  add column if not exists overtime_hours numeric(6, 2) default 0.00,
  add column if not exists compensation_snapshot jsonb,
  add column if not exists updated_at timestamp with time zone default timezone('utc'::text, now());

-- Unique constraint to prevent duplicate active records for same user + job + date
create unique index if not exists idx_attendance_unique_user_job_date
  on public.attendance_records(user_id, job_id, date)
  where job_id is not null;

-- 3. ATTENDANCE ADJUSTMENT HISTORY (AUDIT TRAIL FOR CORRECTIONS)
create table if not exists public.attendance_adjustment_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  attendance_id uuid references public.attendance_records on delete cascade not null,
  previous_data jsonb not null,
  new_data jsonb not null,
  reason text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.attendance_adjustment_history enable row level security;

create policy "Users can manage own attendance adjustments"
  on public.attendance_adjustment_history for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. PAYROLL RECORDS (TRACKS PAY PERIODS & SALARY RECEIPT CONFIRMATION)
create table if not exists public.payroll_records (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  job_id uuid references public.jobs on delete cascade not null,
  period_start date not null,
  period_end date not null,
  payout_date date not null,
  worked_days integer default 0,
  regular_hours numeric(8, 2) default 0.00,
  overtime_hours numeric(8, 2) default 0.00,
  gross_earnings numeric(15, 2) default 0.00,
  deductions numeric(15, 2) default 0.00,
  net_earnings numeric(15, 2) default 0.00,
  payment_status text not null default 'estimated', -- 'estimated', 'pending', 'paid', 'partially_paid', 'adjusted'
  transaction_id uuid references public.transactions on delete set null,
  paid_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint unique_payroll_period unique (user_id, job_id, period_start, period_end)
);

alter table public.payroll_records enable row level security;

create policy "Users can manage own payroll records"
  on public.payroll_records for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_payroll_user_job on public.payroll_records(user_id, job_id, period_start desc);
