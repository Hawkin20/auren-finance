-- =========================================================================
-- MIGRATION 004: FIX SUPABASE TABLE EDITOR ROLE UPDATES & CLAIM FIRST ADMIN
-- Allows changing roles in the Supabase Table Editor / SQL Editor without P0001 error
-- =========================================================================

-- 1. UPDATE SECURITY FUNCTION TO RECOGNIZE SERVICE ROLE / TABLE EDITOR
create or replace function public.enforce_profile_security()
returns trigger as $$
begin
  -- Allow direct edits from Supabase Table Editor, SQL Editor, or postgres superuser
  if auth.uid() is null or current_user in ('postgres', 'service_role', 'supabase_admin') then
    new.updated_at := timezone('utc'::text, now());
    return new;
  end if;

  -- Prevent changing role unless caller is already an admin
  if old.role is distinct from new.role and not public.is_admin() then
    raise exception 'Unauthorized: You cannot change your own role to administrator.';
  end if;

  -- Controlled account_status transitions for regular users
  if old.account_status is distinct from new.account_status and not public.is_admin() then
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

-- 2. INSTANTLY SET YOUR USER ACCOUNT TO ADMIN
update public.profiles
set role = 'admin',
    account_status = 'active',
    onboarding_completed = true,
    updated_at = timezone('utc'::text, now())
where email = 'vincentecaldre25@gmail.com';
