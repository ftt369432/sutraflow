import React, { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, Mail, RefreshCw, Unlink, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { toast } from 'sonner';
import {
  sutraOAuthPipeline,
  type OAuthProvider,
  type OAuthVaultStatus,
} from '../../services/oauth/sutraOAuthPipeline';

export function OAuthVaultPanel() {
  const [status, setStatus] = useState<OAuthVaultStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyProvider, setBusyProvider] = useState<OAuthProvider | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const data = await sutraOAuthPipeline.getStatus();
      setStatus(data);
    } catch {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const oauthState = params.get('oauth');
      const provider = params.get('provider');
      const account = params.get('account');
      const reason = params.get('reason');
      if (oauthState === 'connected' && provider) {
        toast.success(`Connected ${provider}${account ? ` (${account})` : ''} to your encrypted SutraFlow OAuth Vault!`);
      } else if (oauthState === 'error') {
        toast.error(`OAuth connection failed${reason ? `: ${reason}` : ''}`);
      }
    }
  }, [loadStatus]);

  const handleConnect = async (provider: OAuthProvider) => {
    setBusyProvider(provider);
    try {
      const authUrl = await sutraOAuthPipeline.startConnect(provider, '/email/settings');
      window.location.assign(authUrl);
    } catch (err: any) {
      toast.error(err?.message || `Could not start ${provider} OAuth`);
      setBusyProvider(null);
    }
  };

  const handleDisconnect = async (provider: OAuthProvider) => {
    setBusyProvider(provider);
    try {
      await sutraOAuthPipeline.disconnect(provider);
      toast.success(`Disconnected ${provider} from OAuth Vault`);
      await loadStatus();
    } catch (err: any) {
      toast.error(err?.message || `Failed to disconnect ${provider}`);
    } finally {
      setBusyProvider(null);
    }
  };

  const handleTestSync = async (provider: OAuthProvider) => {
    setBusyProvider(provider);
    setTestResult(null);
    try {
      const tool = provider === 'google' ? 'google.list_emails' : 'microsoft.list_emails';
      const res = await sutraOAuthPipeline.executeTool(tool, { limit: 5 });
      const count = res.output?.messages?.length || 0;
      const latest = res.output?.messages?.[0]?.subject;
      const msg = `Synced ${count} recent emails from ${res.account}${latest ? ` — Latest: "${latest}"` : ''}`;
      setTestResult(msg);
      toast.success(msg);
    } catch (err: any) {
      toast.error(err?.message || 'Test sync failed');
    } finally {
      setBusyProvider(null);
    }
  };

  const providers: Array<{ id: OAuthProvider; label: string; desc: string }> = [
    {
      id: 'google',
      label: 'Google (Gmail & Calendar)',
      desc: '1-click OAuth via official Gmail & Google Calendar REST APIs — no App Password required.',
    },
    {
      id: 'microsoft',
      label: 'Microsoft (Outlook & Calendar)',
      desc: '1-click OAuth via Microsoft Graph API for Outlook.com & Microsoft 365.',
    },
  ];

  return (
    <Card className="border-blue-500/20">
      <CardHeader>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-500" />
            <CardTitle>SutraFlow Private OAuth Pipeline</CardTitle>
          </div>
          <Button variant="ghost" size="sm" onClick={loadStatus} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
        <CardDescription>
          Self-hosted AES-256-GCM encrypted token vault on Cloudflare Workers + Supabase. Strictly isolated per user account.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!loading && !status && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
            <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <span>
              Cloud OAuth Pipeline runs on <strong>https://sutraflow.us</strong> (Cloudflare Workers). On localhost, use the Google App Password / IMAP form below.
            </span>
          </div>
        )}

        {status && !status.vaultReady && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
            <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <span>
              Vault secrets not configured on Cloudflare Workers yet. Run the migration in <code>supabase/migrations/20261218_user_oauth_connections.sql</code> and set <code>SUPABASE_URL</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code>, and <code>OAUTH_ENCRYPTION_KEY</code> via Wrangler.
            </span>
          </div>
        )}

        {status && (
          <div className="grid gap-4 md:grid-cols-2">
            {providers.map((p) => {
              const conn = status.connections.find((c) => c.provider === p.id);
              const configured = status.providers[p.id];
              const isBusy = busyProvider === p.id;
              return (
                <div key={p.id} className="rounded-xl border p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-sm">
                        <Mail className="h-4 w-4 text-blue-500" />
                        {p.label}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{p.desc}</p>
                    </div>
                    {conn ? (
                      <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
                        <CheckCircle2 className="h-3 w-3 mr-1" /> Connected
                      </Badge>
                    ) : configured ? (
                      <Badge variant="outline">Ready</Badge>
                    ) : (
                      <Badge variant="secondary">Needs Keys</Badge>
                    )}
                  </div>

                  {conn && (
                    <div className="text-xs text-muted-foreground bg-muted/50 rounded-md px-2.5 py-1.5">
                      Signed in as <strong className="text-foreground">{conn.account_email}</strong>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {!conn ? (
                      <Button
                        size="sm"
                        disabled={!status.vaultReady || !configured || isBusy}
                        onClick={() => handleConnect(p.id)}
                      >
                        <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                        {isBusy ? 'Redirecting...' : `Connect ${p.id === 'google' ? 'Google' : 'Microsoft'}`}
                      </Button>
                    ) : (
                      <>
                        <Button size="sm" variant="outline" disabled={isBusy} onClick={() => handleTestSync(p.id)}>
                          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isBusy ? 'animate-spin' : ''}`} />
                          Test Inbox Sync
                        </Button>
                        <Button size="sm" variant="destructive" disabled={isBusy} onClick={() => handleDisconnect(p.id)}>
                          <Unlink className="h-3.5 w-3.5 mr-1.5" />
                          Disconnect
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {testResult && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            {testResult}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
