-- SutraFlow Business Agentification Leads Table
-- Run once in Supabase Dashboard -> SQL Editor

create table if not exists public.agentification_leads (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  work_email text not null,
  company_name text not null,
  team_size text,
  industry text,
  bottlenecks text[] default '{}',
  infrastructure_preference text,
  weekly_manual_hours text,
  projected_annual_hours_saved integer default 0,
  projected_annual_roi_usd integer default 0,
  brief_markdown text,
  status text default 'new',
  created_at timestamptz not null default now()
);

create index if not exists idx_agentification_leads_created_at
  on public.agentification_leads (created_at desc);

alter table public.agentification_leads enable row level security;

-- Allow public visitors on sutraflow.us to submit an audit lead
drop policy if exists "Allow public lead insert" on public.agentification_leads;
create policy "Allow public lead insert"
  on public.agentification_leads
  for insert
  to anon, authenticated
  with check (true);

-- Only authenticated workspace owners can read/update leads
drop policy if exists "Allow authenticated lead read" on public.agentification_leads;
create policy "Allow authenticated lead read"
  on public.agentification_leads
  for select
  to authenticated
  using (true);
