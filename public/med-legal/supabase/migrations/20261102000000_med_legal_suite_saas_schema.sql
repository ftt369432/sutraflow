-- =============================================================================
-- CALIFORNIA WCAB & MEDICAL-LEGAL 2026 MASTER SUITE (SAAS EDITION)
-- Supabase PostgreSQL Schema & Row-Level Security (RLS) Policies
-- Migration: 20261102000000_med_legal_suite_saas_schema.sql
-- =============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. PRACTITIONER PROFILES (Linked to auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    email text unique not null,
    full_name text,
    bar_or_uan_number text,
    firm_name text,
    persona_role text default 'applicant_attorney' check (persona_role in ('applicant_attorney', 'lien_claimant', 'hearing_rep', 'qme_physician', 'firm_admin')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
    on public.profiles for select
    using (auth.uid() = id);

create policy "Users can update their own profile"
    on public.profiles for update
    using (auth.uid() = id);

-- -----------------------------------------------------------------------------
-- 2. SUBSCRIPTIONS & SEAT LICENSING (Stripe / LemonSqueezy Webhook Synced)
-- -----------------------------------------------------------------------------
create table if not exists public.subscriptions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    tier text not null default 'free' check (tier in ('free', 'pro_solo', 'firm_seat', 'enterprise')),
    status text not null default 'active' check (status in ('active', 'trialing', 'past_due', 'canceled')),
    stripe_customer_id text,
    stripe_subscription_id text,
    seat_limit integer not null default 1,
    current_period_end timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_user_id on public.subscriptions(user_id);

alter table public.subscriptions enable row level security;

create policy "Users can view their own subscription"
    on public.subscriptions for select
    using (auth.uid() = user_id);

-- Security definer helper to check whether the current user holds an active paid subscription
create or replace function public.has_active_pro_subscription(check_user_id uuid)
returns boolean
language sql
security definer
stable
as $$
    select exists (
        select 1
        from public.subscriptions s
        where s.user_id = check_user_id
          and s.tier in ('pro_solo', 'firm_seat', 'enterprise')
          and s.status in ('active', 'trialing')
          and (s.current_period_end is null or s.current_period_end > now())
    );
$$;

-- -----------------------------------------------------------------------------
-- 3. TREATISE & CASE LAW ITEMS (Paywalled via RLS: Free Preview vs Pro Tier)
-- -----------------------------------------------------------------------------
create table if not exists public.treatise_items (
    id uuid primary key default gen_random_uuid(),
    item_type text not null check (item_type in ('rule', 'case', 'trap', 'chapter', 'objection')),
    slug text unique not null,
    title text not null,
    division_number text,
    chapter_number integer,
    citation text,
    codes text,
    is_free_preview boolean not null default false,
    summary_json jsonb not null default '{}'::jsonb,
    full_markdown text not null,
    updated_at timestamptz not null default now()
);

create index if not exists idx_treatise_items_type on public.treatise_items(item_type);
create index if not exists idx_treatise_items_free on public.treatise_items(is_free_preview);

alter table public.treatise_items enable row level security;

-- Anyone (even anonymous/free tier) can read items marked as free preview (e.g., 8 CCR Crosswalk & Calculator)
create policy "Free preview items are readable by everyone"
    on public.treatise_items for select
    using (is_free_preview = true);

-- Full 115 Chapters, 112 En Banc Briefs, and Trial Manual require an active Pro/Firm subscription
create policy "Pro subscribers can read all treatise and trial manual items"
    on public.treatise_items for select
    using (public.has_active_pro_subscription(auth.uid()));

-- -----------------------------------------------------------------------------
-- 4. SAVED DEFENSE EXHIBIT STRIKE SHEETS & MOTIONS IN LIMINE (ZERO-PHI)
-- -----------------------------------------------------------------------------
create table if not exists public.saved_strike_sheets (
    id uuid primary key default gen_random_uuid(),
    client_notebook_id text unique not null,
    user_id uuid not null references auth.users(id) on delete cascade,
    case_alias text not null,
    msc_cutoff_date date,
    raw_exhibits text not null,
    generated_motion text not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint chk_zero_phi_ssn check (raw_exhibits !~ '\m\d{3}-\d{2}-\d{4}\M')
);

create index if not exists idx_saved_strike_sheets_user on public.saved_strike_sheets(user_id);

alter table public.saved_strike_sheets enable row level security;

create policy "Users can view their own saved strike sheets"
    on public.saved_strike_sheets for select
    using (auth.uid() = user_id);

create policy "Users can insert their own saved strike sheets"
    on public.saved_strike_sheets for insert
    with check (auth.uid() = user_id);

create policy "Users can update their own saved strike sheets"
    on public.saved_strike_sheets for update
    using (auth.uid() = user_id);

create policy "Users can delete their own saved strike sheets"
    on public.saved_strike_sheets for delete
    using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 5. USER TRIAL NOTEBOOK ANNOTATIONS & BOOKMARKS
-- -----------------------------------------------------------------------------
create table if not exists public.user_trial_notes (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    item_slug text not null,
    custom_spoken_objection text,
    bench_notes text,
    is_bookmarked boolean not null default true,
    updated_at timestamptz not null default now(),
    unique (user_id, item_slug)
);

alter table public.user_trial_notes enable row level security;

create policy "Users manage their own trial notes and bookmarks"
    on public.user_trial_notes for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

