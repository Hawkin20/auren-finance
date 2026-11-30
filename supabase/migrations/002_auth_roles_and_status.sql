-- =========================================================================
-- AUREN FINANCE: PHASE 2 - AUTH ROLES, ACCOUNT STATUS & AUDIT LOGS
-- Enforces Role-Based Access Control (RBAC), Anti-Escalation, and Privacy
-- =========================================================================

-- 1. ADD ROLE, ACCOUNT STATUS, AND TRIAL FIELDS TO PROFILES
alter table public.profiles
  add column if not exists role text not null default 'user' check (role in ('user', 'admin')),
  add column if not exists account_status text not null default 'onboarding_required' check (account_status in ('onboarding_required', 'trial_active', 'active', 'expired', 'suspended', 'pending_review')),
  add column if not exists trial_ends_at timestamp with time zone,
  add column if not exists onboarding_completed boolean default false;

-- 2. HELPER FUNCTION: CHECK IF CURRENT USER IS ADMIN
create or replace function public.is_admin()
returns boolean as $$
begin
  return exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
end;
$$ language plpgsql security definer stable;

-- 3. AUDIT LOGS TABLE
create table if not exists public.audit_logs (
  id uuid default gen_random_uuid() primary key,
  actor_id uuid references auth.users on delete set null,
  action text not null,
  target_id uuid,
  metadata jsonb default '{}'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.audit_logs enable row level security;

-- Only Admins can view audit logs
create policy "Admins can view audit logs"
  on public.audit_logs for select
  using (public.is_admin());

-- Authenticated users or functions can insert audit events
create policy "Authenticated users can insert audit logs"
  on public.audit_logs for insert
  with check (auth.uid() is not null);

-- UPDATE and DELETE are DENIED for everyone (Tamper-proof audit trail)

-- 4. PREVENT SELF ROLE ESCALATION TRIGGER
create or replace function public.enforce_profile_security()
returns trigger as $$
begin
  -- Prevent changing role unless caller is already an admin
  if old.role is distinct from new.role and not public.is_admin() then
    raise exception 'Unauthorized: You cannot change your own role to administrator.';
  end if;

  -- Controlled account_status transitions
  if old.account_status is distinct from new.account_status and not public.is_admin() then
    -- Regular user is ONLY permitted to transition from 'onboarding_required' to 'trial_active' upon claiming trial
    if old.account_status = 'onboarding_required' and new.account_status = 'trial_active' then
      new.trial_ends_at := now() + interval '14 days';
      new.onboarding_completed := true;
    else
      raise exception 'Unauthorized: Account status changes require administrator authorization.';
    end if;
  end if;

  new.updated_at := timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists tr_enforce_profile_security on public.profiles;
create trigger tr_enforce_profile_security
  before update on public.profiles
  for each row execute procedure public.enforce_profile_security();

-- 5. ADMIN PROFILE VIEW POLICY
-- Allow admins to view all profiles for user management, while regular users view only their own
drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

-- Allow admins to update user profiles (e.g. suspend or restore)
drop policy if exists "Admins can update user status" on public.profiles;
create policy "Admins can update user status"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin());

-- 6. RPC FUNCTION: ADMIN CHANGE USER STATUS WITH AUDIT LOGGING
create or replace function public.admin_set_user_status(target_user_id uuid, new_status text)
returns boolean as $$
declare
  caller_id uuid := auth.uid();
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Only administrators can update account status.';
  end if;

  update public.profiles
  set account_status = new_status,
      updated_at = now()
  where id = target_user_id;

  -- Record audit log
  insert into public.audit_logs (actor_id, action, target_id, metadata)
  values (
    caller_id,
    'ADMIN_USER_STATUS_CHANGE',
    target_user_id,
    jsonb_build_object('new_status', new_status)
  );

  return true;
end;
$$ language plpgsql security definer;

-- 7. INITIAL ADMIN SEED HELPER (Safe utility to grant first admin by email)
create or replace function public.claim_first_admin(admin_email text)
returns boolean as $$
declare
  admin_count integer;
begin
  select count(*) into admin_count from public.profiles where role = 'admin';
  -- Only allow if NO administrator exists yet in the entire system
  if admin_count = 0 then
    update public.profiles
    set role = 'admin',
        account_status = 'active'
    where email = admin_email;

    insert into public.audit_logs (actor_id, action, target_id, metadata)
    values (
      (select id from public.profiles where email = admin_email),
      'INITIAL_ADMIN_CLAIMED',
      (select id from public.profiles where email = admin_email),
      jsonb_build_object('email', admin_email)
    );
    return true;
  end if;
  return false;
end;
$$ language plpgsql security definer;
