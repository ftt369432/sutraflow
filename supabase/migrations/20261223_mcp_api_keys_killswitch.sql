-- SutraFlow MCP Billing Kill-Switch Table
-- Run once in Supabase SQL Editor.
-- workers/mcp-gateway.ts verifies SHA-256(Bearer token) against this table.
-- Flipping is_active = false or subscription_status != 'active' shuts off
-- the client's MCP within 60 seconds (HTTP 402 Payment Required).

CREATE TABLE IF NOT EXISTS public.mcp_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  client_label TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE, -- lowercase hex SHA-256 of the raw `sk-sutra-...` key
  is_active BOOLEAN NOT NULL DEFAULT true,
  subscription_status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'trialing' | 'past_due' | 'canceled' | 'unpaid'
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mcp_api_keys_hash ON public.mcp_api_keys(key_hash);
CREATE INDEX IF NOT EXISTS idx_mcp_api_keys_user ON public.mcp_api_keys(user_id);

ALTER TABLE public.mcp_api_keys ENABLE ROW LEVEL SECURITY;

-- Users can only read their own key metadata (never raw keys); service role manages billing status
DROP POLICY IF EXISTS "Users view own MCP keys" ON public.mcp_api_keys;
CREATE POLICY "Users view own MCP keys"
  ON public.mcp_api_keys FOR SELECT
  USING (auth.uid() = user_id);
