-- =========================================================================
-- AUREN FINANCE: PHASE 5 - PERSONALIZATION & UI PREFERENCES
-- Adds theme mode, 6 accent colors, font sizes, dashboard layout preferences,
-- and repairs Table Editor admin role updates.
-- =========================================================================

-- 1. ADD PERSONALIZATION COLUMNS TO PROFILES
alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists language text not null default 'en' check (language in ('en', 'fil')),
  add column if not exists theme_mode text not null default 'system' check (theme_mode in ('light', 'dark', 'system')),
  add column if not exists accent_color text not null default 'emerald' check (accent_color in ('emerald', 'ocean', 'lavender', 'rose', 'amber', 'slate')),
  add column if not exists font_size text not null default 'medium' check (font_size in ('small', 'medium', 'large')),
  add column if not exists dashboard_layout jsonb default '{"recent_transactions": true, "spending_limits": true, "upcoming_bills": true, "work_summary": true, "cashflow_chart": true}'::jsonb;

-- 2. REPAIR SECURITY FUNCTION FOR TABLE EDITOR & SQL EDITOR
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

  -- Controlled account_status transitions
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

-- 3. ENSURE YOUR ACCOUNT IS FULL ADMINISTRATOR
update public.profiles
set role = 'admin',
    account_status = 'active',
    onboarding_completed = true,
    updated_at = timezone('utc'::text, now())
where email = 'vincentecaldre25@gmail.com';

-- 4. RPC TO SAVE PERSONALIZATION PREFERENCES IN DATABASE
create or replace function public.save_user_preferences(
  p_theme_mode text,
  p_accent_color text,
  p_preferred_currency text,
  p_font_size text default 'medium',
  p_dashboard_layout jsonb default null
)
returns boolean as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Unauthenticated user';
  end if;

  update public.profiles
  set theme_mode = p_theme_mode,
      accent_color = p_accent_color,
      preferred_currency = p_preferred_currency,
      font_size = coalesce(p_font_size, font_size),
      dashboard_layout = coalesce(p_dashboard_layout, dashboard_layout),
      updated_at = timezone('utc'::text, now())
  where id = v_uid;

  return true;
end;
$$ language plpgsql security definer;
