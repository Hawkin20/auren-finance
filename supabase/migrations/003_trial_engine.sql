-- =========================================================================
-- AUREN FINANCE: PHASE 3 - REAL-TIME TRIAL ENGINE & ADMIN CONTROLS
-- Server-authoritative trial countdown, expiration automation, and audit trail
-- =========================================================================

-- 1. ADD TRIAL TIMESTAMPS
alter table public.profiles
  add column if not exists trial_started_at timestamp with time zone,
  add column if not exists trial_expires_at timestamp with time zone;

-- Backfill / sync trial_expires_at from trial_ends_at if exists
update public.profiles
set trial_expires_at = coalesce(trial_expires_at, trial_ends_at),
    trial_started_at = coalesce(trial_started_at, created_at)
where trial_ends_at is not null;

-- 2. SECURE TRIAL CLAIM RPC FUNCTION
create or replace function public.claim_user_trial(p_currency text, p_username text)
returns jsonb as $$
declare
  v_uid uuid := auth.uid();
  v_current_status text;
  v_expires timestamp with time zone;
begin
  if v_uid is null then
    raise exception 'Unauthenticated user';
  end if;

  select account_status into v_current_status
  from public.profiles
  where id = v_uid;

  -- Prevent duplicate trial claim
  if v_current_status is distinct from 'onboarding_required' then
    raise exception 'Trial already claimed or account already active.';
  end if;

  v_expires := timezone('utc'::text, now()) + interval '14 days';

  update public.profiles
  set username = lower(trim(p_username)),
      preferred_currency = p_currency,
      account_status = 'trial_active',
      trial_started_at = timezone('utc'::text, now()),
      trial_expires_at = v_expires,
      trial_ends_at = v_expires,
      onboarding_completed = true,
      updated_at = timezone('utc'::text, now())
  where id = v_uid;

  -- Insert audit log
  insert into public.audit_logs (actor_id, action, target_id, metadata)
  values (
    v_uid,
    'TRIAL_CLAIMED_14_DAYS',
    v_uid,
    jsonb_build_object('expires_at', v_expires, 'currency', p_currency)
  );

  return jsonb_build_object('success', true, 'expires_at', v_expires);
end;
$$ language plpgsql security definer;

-- 3. ADMIN EXTEND TRIAL RPC
create or replace function public.admin_extend_trial(target_user_id uuid, days_to_add integer, reason text)
returns jsonb as $$
declare
  v_caller uuid := auth.uid();
  v_old_expires timestamp with time zone;
  v_new_expires timestamp with time zone;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Only administrators can extend trials.';
  end if;

  select trial_expires_at into v_old_expires
  from public.profiles
  where id = target_user_id;

  -- Calculate new expiration date from either current expiry or now
  if v_old_expires is not null and v_old_expires > now() then
    v_new_expires := v_old_expires + (days_to_add || ' days')::interval;
  else
    v_new_expires := timezone('utc'::text, now()) + (days_to_add || ' days')::interval;
  end if;

  update public.profiles
  set trial_expires_at = v_new_expires,
      trial_ends_at = v_new_expires,
      account_status = 'trial_active',
      updated_at = timezone('utc'::text, now())
  where id = target_user_id;

  -- Audit log entry
  insert into public.audit_logs (actor_id, action, target_id, metadata)
  values (
    v_caller,
    'ADMIN_TRIAL_EXTENDED',
    target_user_id,
    jsonb_build_object(
      'days_added', days_to_add,
      'old_expires', v_old_expires,
      'new_expires', v_new_expires,
      'reason', reason
    )
  );

  return jsonb_build_object('success', true, 'new_expires_at', v_new_expires);
end;
$$ language plpgsql security definer;

-- 4. ADMIN REVOKE TRIAL RPC
create or replace function public.admin_revoke_trial(target_user_id uuid, reason text)
returns jsonb as $$
declare
  v_caller uuid := auth.uid();
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: Only administrators can revoke trials.';
  end if;

  update public.profiles
  set account_status = 'expired',
      trial_expires_at = timezone('utc'::text, now()),
      trial_ends_at = timezone('utc'::text, now()),
      updated_at = timezone('utc'::text, now())
  where id = target_user_id;

  -- Audit log entry
  insert into public.audit_logs (actor_id, action, target_id, metadata)
  values (
    v_caller,
    'ADMIN_TRIAL_REVOKED',
    target_user_id,
    jsonb_build_object('reason', reason)
  );

  return jsonb_build_object('success', true);
end;
$$ language plpgsql security definer;

-- 5. AUTOMATED EXPIRATION CHECK FUNCTION (Idempotent)
create or replace function public.check_expired_trials()
returns integer as $$
declare
  expired_count integer := 0;
begin
  with to_expire as (
    update public.profiles
    set account_status = 'expired',
        updated_at = timezone('utc'::text, now())
    where account_status = 'trial_active'
      and trial_expires_at is not null
      and trial_expires_at <= timezone('utc'::text, now())
    returning id, trial_expires_at
  )
  select count(*) into expired_count from to_expire;

  return expired_count;
end;
$$ language plpgsql security definer;

-- 6. ADMIN SET USER ROLE RPC (Toggle user <-> admin)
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
      updated_at = now()
  where id = target_user_id;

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
