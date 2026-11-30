-- =========================================================================
-- AUREN FINANCE: MIGRATION 006 - BULLETPROOF ADMIN & TABLE EDITOR ROLE FIX
-- Allows changing user roles in both Supabase Table Editor and Admin Console
-- Guarantees vincentecaldre25@gmail.com is master superadmin
-- =========================================================================

-- 1. BULLETPROOF IS_ADMIN FUNCTION
create or replace function public.is_admin()
returns boolean as $$
declare
  v_uid uuid := auth.uid();
begin
  -- A. Table Editor, SQL Editor, Postgres Superuser, or Service Role
  if v_uid is null or current_user in ('postgres', 'service_role', 'supabase_admin') then
    return true;
  end if;

  -- B. Master Developer Email is ALWAYS superadmin
  if exists (
    select 1 from auth.users
    where id = v_uid and email = 'vincentecaldre25@gmail.com'
  ) then
    return true;
  end if;

  -- C. Any user with role = 'admin' in profiles table
  return exists (
    select 1 from public.profiles
    where id = v_uid and role = 'admin'
  );
end;
$$ language plpgsql security definer;

-- 2. SECURITY TRIGGER: ALLOW ROLE & STATUS UPDATES BY ADMINS & TABLE EDITOR
create or replace function public.enforce_profile_security()
returns trigger as $$
begin
  -- If caller is admin (or Table Editor), allow all changes without restriction
  if public.is_admin() then
    new.updated_at := timezone('utc'::text, now());
    return new;
  end if;

  -- Prevent regular users from promoting themselves to admin
  if old.role is distinct from new.role then
    raise exception 'Unauthorized: Only administrators can update account roles.';
  end if;

  -- Regular users cannot arbitrarily change account status except claiming initial trial
  if old.account_status is distinct from new.account_status then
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

-- 3. BULLETPROOF ADMIN SET USER ROLE RPC
create or replace function public.admin_set_user_role(target_user_id uuid, new_role text)
returns boolean as $$
declare
  caller_id uuid := auth.uid();
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Only administrators can update roles.';
  end if;

  update public.profiles
  set role = new_role,
      updated_at = timezone('utc'::text, now())
  where id = target_user_id;

  -- Log action
  insert into public.audit_logs (actor_id, action, target_id, metadata)
  values (
    caller_id,
    'ADMIN_USER_ROLE_CHANGE',
    target_user_id,
    jsonb_build_object('new_role', new_role)
  );

  return true;
end;
$$ language plpgsql security definer;

-- 4. BULLETPROOF ADMIN SET USER STATUS RPC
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
      updated_at = timezone('utc'::text, now())
  where id = target_user_id;

  -- Log action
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

-- 5. INSTANTLY SET MASTER ADMIN ACCOUNT
update public.profiles
set role = 'admin',
    account_status = 'active',
    onboarding_completed = true,
    updated_at = timezone('utc'::text, now())
where email = 'vincentecaldre25@gmail.com';
