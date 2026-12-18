-- SutraFlow Private OAuth Token Vault (Arcade Replacement)
-- Stores per-user AES-256-GCM encrypted OAuth tokens (Google Gmail/Calendar/Drive, Microsoft Outlook/Calendar/OneDrive).
-- Run once in your Supabase SQL Editor.

create table if not exists public.user_oauth_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('google', 'microsoft')),
  account_email text not null,
  scopes text[] not null default '{}',
  access_token_enc text not null,
  refresh_token_enc text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

create index if not exists idx_user_oauth_connections_user_id
  on public.user_oauth_connections(user_id);

alter table public.user_oauth_connections enable row level security;

-- Users can see their own connection metadata (never decrypted tokens — encryption key lives only in Cloudflare Worker secrets)
drop policy if exists "Users can view own oauth connections" on public.user_oauth_connections;
create policy "Users can view own oauth connections"
  on public.user_oauth_connections
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own oauth connections" on public.user_oauth_connections;
create policy "Users can delete own oauth connections"
  on public.user_oauth_connections
  for delete
  using (auth.uid() = user_id);

-- Inserts and updates are performed exclusively by the Cloudflare Worker using SUPABASE_SERVICE_ROLE_KEY
-- after verifying the caller's Supabase JWT and encrypting tokens with AES-256-GCM.
