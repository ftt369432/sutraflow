import { supabase } from '../../lib/supabase';

export type OAuthProvider = 'google' | 'microsoft';

export interface OAuthConnectionSummary {
  provider: OAuthProvider;
  account_email: string;
  scopes: string[];
  updated_at: string;
}

export interface OAuthVaultStatus {
  vaultReady: boolean;
  providers: {
    google: boolean;
    microsoft: boolean;
  };
  authenticated: boolean;
  connections: OAuthConnectionSummary[];
  supportedTools: string[];
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  try {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (token && !token.startsWith('mock-')) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  } catch {}
  return headers;
}

export const sutraOAuthPipeline = {
  async getStatus(): Promise<OAuthVaultStatus> {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/oauth/status', { headers });
    if (!res.ok) {
      throw new Error(`OAuth vault status unavailable (${res.status})`);
    }
    return res.json();
  },

  async startConnect(provider: OAuthProvider, returnTo = '/email/settings'): Promise<string> {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/oauth/start', {
      method: 'POST',
      headers,
      body: JSON.stringify({ provider, returnTo }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.authUrl) {
      throw new Error(data?.error || `Failed to start ${provider} OAuth flow`);
    }
    return data.authUrl;
  },

  async disconnect(provider: OAuthProvider): Promise<void> {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/oauth/connections/${provider}`, {
      method: 'DELETE',
      headers,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data?.error || `Failed to disconnect ${provider}`);
    }
  },

  async executeTool<T = any>(tool: string, input: Record<string, any> = {}): Promise<{
    ok: boolean;
    provider: OAuthProvider;
    account: string;
    tool: string;
    output: T;
  }> {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/tools/execute', {
      method: 'POST',
      headers,
      body: JSON.stringify({ tool, input }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      throw new Error(data?.error || `Tool ${tool} failed`);
    }
    return data;
  },
};
