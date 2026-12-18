/**
 * SutraFlow Private OAuth Token Vault & Tool Execution Pipeline (Arcade Replacement)
 *
 * Security Architecture:
 * - Every mutating/tool request verifies the caller's Supabase JWT against Supabase Auth.
 * - OAuth tokens are encrypted at rest with AES-256-GCM using Worker secret `OAUTH_ENCRYPTION_KEY`.
 * - OAuth `state` parameter is HMAC-SHA256 signed with a 10-minute expiry to prevent CSRF.
 * - Strict multi-tenant isolation: every Supabase query is scoped to `user_id = eq.<verified_uid>`.
 * - Automatic refresh_token exchange before expiry.
 *
 * Supported Providers & Tools:
 * - google: google.list_emails, google.get_email, google.send_email, google.list_calendar_events
 * - microsoft: microsoft.list_emails, microsoft.get_email, microsoft.send_email, microsoft.list_calendar_events
 */

export interface OAuthPipelineEnv {
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  OAUTH_ENCRYPTION_KEY?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  MICROSOFT_CLIENT_ID?: string;
  MICROSOFT_CLIENT_SECRET?: string;
  MICROSOFT_TENANT_ID?: string;
}

type ProviderId = 'google' | 'microsoft';

interface VerifiedUser {
  id: string;
  email: string;
}

interface StoredConnection {
  id: string;
  user_id: string;
  provider: ProviderId;
  account_email: string;
  scopes: string[];
  access_token_enc: string;
  refresh_token_enc: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

const GOOGLE_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/calendar.events',
];

const MICROSOFT_SCOPES = [
  'openid',
  'email',
  'profile',
  'offline_access',
  'User.Read',
  'Mail.Read',
  'Mail.Send',
  'Mail.ReadWrite',
  'Calendars.ReadWrite',
];

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function deriveAesKey(secret: string): Promise<CryptoKey> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function deriveHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function encryptToken(plaintext: string, secret: string): Promise<string> {
  const key = await deriveAesKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  const cipher = new Uint8Array(cipherBuf);
  const combined = new Uint8Array(iv.length + cipher.length);
  combined.set(iv, 0);
  combined.set(cipher, iv.length);
  return `v1.${bytesToBase64Url(combined)}`;
}

async function decryptToken(payload: string, secret: string): Promise<string> {
  if (!payload.startsWith('v1.')) throw new Error('Invalid encrypted token format');
  const combined = base64UrlToBytes(payload.slice(3));
  const iv = combined.slice(0, 12);
  const cipher = combined.slice(12);
  const key = await deriveAesKey(secret);
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
  return new TextDecoder().decode(plainBuf);
}

async function signState(data: Record<string, unknown>, secret: string): Promise<string> {
  const payload = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(data)));
  const key = await deriveHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return `${payload}.${bytesToBase64Url(new Uint8Array(sig))}`;
}

async function verifyState(state: string, secret: string): Promise<Record<string, any> | null> {
  const parts = state.split('.');
  if (parts.length !== 2) return null;
  const [payload, sigB64] = parts;
  const key = await deriveHmacKey(secret);
  const ok = await crypto.subtle.verify(
    'HMAC',
    key,
    base64UrlToBytes(sigB64),
    new TextEncoder().encode(payload)
  );
  if (!ok) return null;
  try {
    const decoded = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload)));
    if (typeof decoded.exp !== 'number' || Date.now() > decoded.exp) return null;
    return decoded;
  } catch {
    return null;
  }
}

function getVaultConfig(env: OAuthPipelineEnv) {
  const supabaseUrl = (env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const encKey = (env.OAUTH_ENCRYPTION_KEY || '').trim();
  const googleConfigured = Boolean((env.GOOGLE_CLIENT_ID || '').trim() && (env.GOOGLE_CLIENT_SECRET || '').trim());
  const microsoftConfigured = Boolean((env.MICROSOFT_CLIENT_ID || '').trim() && (env.MICROSOFT_CLIENT_SECRET || '').trim());
  return {
    supabaseUrl,
    serviceKey,
    encKey,
    vaultReady: Boolean(supabaseUrl && serviceKey && encKey),
    googleConfigured,
    microsoftConfigured,
  };
}

async function verifySupabaseJwt(request: Request, env: OAuthPipelineEnv): Promise<VerifiedUser | null> {
  const { supabaseUrl, serviceKey } = getVaultConfig(env);
  if (!supabaseUrl || !serviceKey) return null;

  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const jwt = authHeader.slice(7).trim();
  if (!jwt || jwt.startsWith('mock-')) return null;

  const resp = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${jwt}`,
      apikey: serviceKey,
    },
  });
  if (!resp.ok) return null;
  const user = (await resp.json().catch(() => null)) as any;
  if (!user?.id || !user?.email) return null;
  return { id: String(user.id), email: String(user.email) };
}

async function supabaseRest(
  env: OAuthPipelineEnv,
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const { supabaseUrl, serviceKey } = getVaultConfig(env);
  return fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
}

async function getUserConnection(
  env: OAuthPipelineEnv,
  userId: string,
  provider: ProviderId
): Promise<StoredConnection | null> {
  const resp = await supabaseRest(
    env,
    `user_oauth_connections?user_id=eq.${encodeURIComponent(userId)}&provider=eq.${provider}&select=*`
  );
  if (!resp.ok) return null;
  const rows = (await resp.json().catch(() => [])) as StoredConnection[];
  return rows[0] || null;
}

async function upsertUserConnection(
  env: OAuthPipelineEnv,
  row: {
    user_id: string;
    provider: ProviderId;
    account_email: string;
    scopes: string[];
    access_token_enc: string;
    refresh_token_enc: string | null;
    expires_at: string | null;
  }
): Promise<void> {
  const resp = await supabaseRest(env, `user_oauth_connections?on_conflict=user_id,provider`, {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      ...row,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Failed to persist encrypted OAuth connection (${resp.status}): ${errText.slice(0, 160)}`);
  }
}

async function getValidAccessToken(
  env: OAuthPipelineEnv,
  conn: StoredConnection
): Promise<string> {
  const { encKey } = getVaultConfig(env);
  const accessToken = await decryptToken(conn.access_token_enc, encKey);
  const expiresMs = conn.expires_at ? Date.parse(conn.expires_at) : 0;

  // Still valid for at least 2 minutes
  if (expiresMs && expiresMs - Date.now() > 120_000) {
    return accessToken;
  }

  if (!conn.refresh_token_enc) {
    return accessToken;
  }

  const refreshToken = await decryptToken(conn.refresh_token_enc, encKey);

  if (conn.provider === 'google') {
    const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: (env.GOOGLE_CLIENT_ID || '').trim(),
        client_secret: (env.GOOGLE_CLIENT_SECRET || '').trim(),
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });
    const tokenData = (await tokenResp.json().catch(() => ({}))) as any;
    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error('Google session expired. Please reconnect your Google account in Email Settings.');
    }
    const newExpiresAt = new Date(Date.now() + (Number(tokenData.expires_in) || 3600) * 1000).toISOString();
    const newAccessEnc = await encryptToken(tokenData.access_token, encKey);
    await upsertUserConnection(env, {
      user_id: conn.user_id,
      provider: 'google',
      account_email: conn.account_email,
      scopes: conn.scopes,
      access_token_enc: newAccessEnc,
      refresh_token_enc: conn.refresh_token_enc,
      expires_at: newExpiresAt,
    });
    return tokenData.access_token;
  }

  // Microsoft refresh
  const tenant = (env.MICROSOFT_TENANT_ID || 'common').trim();
  const tokenResp = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: (env.MICROSOFT_CLIENT_ID || '').trim(),
      client_secret: (env.MICROSOFT_CLIENT_SECRET || '').trim(),
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
      scope: MICROSOFT_SCOPES.join(' '),
    }),
  });
  const tokenData = (await tokenResp.json().catch(() => ({}))) as any;
  if (!tokenResp.ok || !tokenData.access_token) {
    throw new Error('Microsoft session expired. Please reconnect your Microsoft account in Email Settings.');
  }
  const newExpiresAt = new Date(Date.now() + (Number(tokenData.expires_in) || 3600) * 1000).toISOString();
  const newAccessEnc = await encryptToken(tokenData.access_token, encKey);
  const newRefreshEnc = tokenData.refresh_token
    ? await encryptToken(tokenData.refresh_token, encKey)
    : conn.refresh_token_enc;
  await upsertUserConnection(env, {
    user_id: conn.user_id,
    provider: 'microsoft',
    account_email: conn.account_email,
    scopes: conn.scopes,
    access_token_enc: newAccessEnc,
    refresh_token_enc: newRefreshEnc,
    expires_at: newExpiresAt,
  });
  return tokenData.access_token;
}

function getGoogleHeader(headers: Array<{ name: string; value: string }>, name: string): string {
  const hit = headers.find((h) => h.name.toLowerCase() === name.toLowerCase());
  return hit?.value || '';
}

function decodeGmailBody(payload: any): { text: string; html: string } {
  let text = '';
  let html = '';
  const walk = (part: any) => {
    if (!part) return;
    if (part.body?.data) {
      const decoded = new TextDecoder().decode(base64UrlToBytes(part.body.data));
      if (part.mimeType === 'text/plain' && !text) text = decoded;
      if (part.mimeType === 'text/html' && !html) html = decoded;
    }
    if (Array.isArray(part.parts)) {
      for (const p of part.parts) walk(p);
    }
  };
  walk(payload);
  return { text, html };
}

async function executeGoogleTool(accessToken: string, tool: string, input: Record<string, any>) {
  const authHeaders = { Authorization: `Bearer ${accessToken}` };

  if (tool === 'google.list_emails') {
    const maxResults = Math.min(Math.max(Number(input.limit) || 25, 1), 100);
    const q = String(input.query || '').trim();
    const labelIds = String(input.label || 'INBOX').trim();
    const params = new URLSearchParams({ maxResults: String(maxResults) });
    if (q) params.set('q', q);
    if (labelIds && !q) params.set('labelIds', labelIds);

    const listResp = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?${params}`, {
      headers: authHeaders,
    });
    const listData = (await listResp.json().catch(() => ({}))) as any;
    if (!listResp.ok) throw new Error(listData?.error?.message || `Gmail list failed (${listResp.status})`);

    const ids: Array<{ id: string }> = Array.isArray(listData.messages) ? listData.messages.slice(0, 30) : [];
    const details = await Promise.all(
      ids.map(async ({ id }) => {
        const r = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=Date`,
          { headers: authHeaders }
        );
        if (!r.ok) return null;
        const m = (await r.json()) as any;
        const hdrs = m.payload?.headers || [];
        const labels: string[] = m.labelIds || [];
        return {
          id: m.id,
          threadId: m.threadId,
          subject: getGoogleHeader(hdrs, 'Subject') || '(No Subject)',
          from: getGoogleHeader(hdrs, 'From') || 'Unknown',
          to: getGoogleHeader(hdrs, 'To') || '',
          date: getGoogleHeader(hdrs, 'Date') || new Date(Number(m.internalDate || Date.now())).toISOString(),
          snippet: m.snippet || '',
          read: !labels.includes('UNREAD'),
          starred: labels.includes('STARRED'),
          labels,
        };
      })
    );

    return {
      messages: details.filter(Boolean),
      nextPageToken: listData.nextPageToken || null,
      resultSizeEstimate: listData.resultSizeEstimate || details.length,
    };
  }

  if (tool === 'google.get_email') {
    const id = String(input.id || '').trim();
    if (!id) throw new Error('Email id is required');
    const r = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`, {
      headers: authHeaders,
    });
    const m = (await r.json().catch(() => ({}))) as any;
    if (!r.ok) throw new Error(m?.error?.message || `Gmail get failed (${r.status})`);
    const hdrs = m.payload?.headers || [];
    const { text, html } = decodeGmailBody(m.payload);
    return {
      id: m.id,
      threadId: m.threadId,
      subject: getGoogleHeader(hdrs, 'Subject') || '(No Subject)',
      from: getGoogleHeader(hdrs, 'From') || 'Unknown',
      to: getGoogleHeader(hdrs, 'To') || '',
      date: getGoogleHeader(hdrs, 'Date') || '',
      snippet: m.snippet || '',
      body: html || text || m.snippet || '',
      textBody: text,
      htmlBody: html,
      labels: m.labelIds || [],
    };
  }

  if (tool === 'google.send_email') {
    const to = Array.isArray(input.to) ? input.to.join(', ') : String(input.to || '').trim();
    const subject = String(input.subject || '(No Subject)');
    const body = String(input.body || '');
    if (!to) throw new Error('Recipient "to" is required');
    const rawMime = [
      `To: ${to}`,
      `Subject: ${subject}`,
      'Content-Type: text/plain; charset="UTF-8"',
      '',
      body,
    ].join('\r\n');
    const raw = bytesToBase64Url(new TextEncoder().encode(rawMime));
    const r = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw }),
    });
    const data = (await r.json().catch(() => ({}))) as any;
    if (!r.ok) throw new Error(data?.error?.message || `Gmail send failed (${r.status})`);
    return { sent: true, id: data.id, threadId: data.threadId };
  }

  if (tool === 'google.list_calendar_events') {
    const maxResults = Math.min(Math.max(Number(input.limit) || 25, 1), 100);
    const timeMin = String(input.timeMin || new Date().toISOString());
    const params = new URLSearchParams({
      maxResults: String(maxResults),
      singleEvents: 'true',
      orderBy: 'startTime',
      timeMin,
    });
    const r = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`, {
      headers: authHeaders,
    });
    const data = (await r.json().catch(() => ({}))) as any;
    if (!r.ok) throw new Error(data?.error?.message || `Google Calendar list failed (${r.status})`);
    return { events: data.items || [] };
  }

  throw new Error(`Unsupported Google tool: ${tool}`);
}

async function executeMicrosoftTool(accessToken: string, tool: string, input: Record<string, any>) {
  const authHeaders = { Authorization: `Bearer ${accessToken}` };

  if (tool === 'microsoft.list_emails') {
    const top = Math.min(Math.max(Number(input.limit) || 25, 1), 50);
    const q = String(input.query || '').trim();
    const params = new URLSearchParams({
      $top: String(top),
      $select: 'id,conversationId,subject,from,toRecipients,receivedDateTime,bodyPreview,isRead',
      $orderby: 'receivedDateTime desc',
    });
    if (q) params.set('$search', `"${q.replace(/"/g, '')}"`);

    const r = await fetch(`https://graph.microsoft.com/v1.0/me/messages?${params}`, {
      headers: authHeaders,
    });
    const data = (await r.json().catch(() => ({}))) as any;
    if (!r.ok) throw new Error(data?.error?.message || `Microsoft Graph list failed (${r.status})`);
    const messages = (data.value || []).map((m: any) => ({
      id: m.id,
      threadId: m.conversationId || m.id,
      subject: m.subject || '(No Subject)',
      from: m.from?.emailAddress?.address || 'Unknown',
      to: (m.toRecipients || []).map((t: any) => t.emailAddress?.address).filter(Boolean).join(', '),
      date: m.receivedDateTime || new Date().toISOString(),
      snippet: m.bodyPreview || '',
      read: Boolean(m.isRead),
      labels: m.isRead ? [] : ['UNREAD'],
    }));
    return { messages, resultSizeEstimate: messages.length };
  }

  if (tool === 'microsoft.get_email') {
    const id = String(input.id || '').trim();
    if (!id) throw new Error('Email id is required');
    const r = await fetch(`https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(id)}`, {
      headers: authHeaders,
    });
    const m = (await r.json().catch(() => ({}))) as any;
    if (!r.ok) throw new Error(m?.error?.message || `Microsoft Graph get failed (${r.status})`);
    return {
      id: m.id,
      threadId: m.conversationId || m.id,
      subject: m.subject || '(No Subject)',
      from: m.from?.emailAddress?.address || 'Unknown',
      to: (m.toRecipients || []).map((t: any) => t.emailAddress?.address).filter(Boolean).join(', '),
      date: m.receivedDateTime || '',
      snippet: m.bodyPreview || '',
      body: m.body?.content || m.bodyPreview || '',
      read: Boolean(m.isRead),
    };
  }

  if (tool === 'microsoft.send_email') {
    const toList = Array.isArray(input.to) ? input.to : [String(input.to || '').trim()].filter(Boolean);
    if (toList.length === 0) throw new Error('Recipient "to" is required');
    const r = await fetch('https://graph.microsoft.com/v1.0/me/sendMail', {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: {
          subject: String(input.subject || '(No Subject)'),
          body: { contentType: 'Text', content: String(input.body || '') },
          toRecipients: toList.map((address: string) => ({ emailAddress: { address } })),
        },
        saveToSentItems: true,
      }),
    });
    if (!r.ok) {
      const data = (await r.json().catch(() => ({}))) as any;
      throw new Error(data?.error?.message || `Microsoft sendMail failed (${r.status})`);
    }
    return { sent: true };
  }

  if (tool === 'microsoft.list_calendar_events') {
    const top = Math.min(Math.max(Number(input.limit) || 25, 1), 50);
    const r = await fetch(
      `https://graph.microsoft.com/v1.0/me/events?$top=${top}&$orderby=start/dateTime desc`,
      { headers: authHeaders }
    );
    const data = (await r.json().catch(() => ({}))) as any;
    if (!r.ok) throw new Error(data?.error?.message || `Microsoft calendar failed (${r.status})`);
    return { events: data.value || [] };
  }

  throw new Error(`Unsupported Microsoft tool: ${tool}`);
}

export async function handleOAuthPipelineRequest(
  request: Request,
  env: OAuthPipelineEnv,
  url: URL,
  jsonResponse: (body: unknown, status?: number, extraHeaders?: Record<string, string>) => Response,
  corsHeaders: Record<string, string>
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...corsHeaders,
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
      },
    });
  }

  const cfg = getVaultConfig(env);

  // 1. GET /api/oauth/status — provider readiness + user's connected accounts (if JWT provided)
  if (url.pathname === '/api/oauth/status' && request.method === 'GET') {
    let connections: Array<{ provider: string; account_email: string; scopes: string[]; updated_at: string }> = [];
    const user = await verifySupabaseJwt(request, env);
    if (user && cfg.vaultReady) {
      const resp = await supabaseRest(
        env,
        `user_oauth_connections?user_id=eq.${encodeURIComponent(user.id)}&select=provider,account_email,scopes,updated_at`
      );
      if (resp.ok) {
        connections = (await resp.json().catch(() => [])) as any[];
      }
    }
    return jsonResponse({
      vaultReady: cfg.vaultReady,
      providers: {
        google: cfg.googleConfigured,
        microsoft: cfg.microsoftConfigured,
      },
      authenticated: Boolean(user),
      connections,
      supportedTools: [
        'google.list_emails',
        'google.get_email',
        'google.send_email',
        'google.list_calendar_events',
        'microsoft.list_emails',
        'microsoft.get_email',
        'microsoft.send_email',
        'microsoft.list_calendar_events',
      ],
    });
  }

  // 2. GET /api/oauth/callback/:provider — OAuth provider redirect target
  const cbMatch = url.pathname.match(/^\/api\/oauth\/callback\/(google|microsoft)$/);
  if (cbMatch && request.method === 'GET') {
    const provider = cbMatch[1] as ProviderId;
    const code = url.searchParams.get('code') || '';
    const state = url.searchParams.get('state') || '';
    const oauthErr = url.searchParams.get('error') || '';

    const redirectBase = `${url.origin}/email/settings`;
    if (oauthErr) {
      return Response.redirect(`${redirectBase}?oauth=error&provider=${provider}&reason=${encodeURIComponent(oauthErr)}`, 302);
    }
    if (!cfg.vaultReady || !code || !state) {
      return Response.redirect(`${redirectBase}?oauth=error&provider=${provider}&reason=missing_params`, 302);
    }

    const verifiedState = await verifyState(state, cfg.encKey);
    if (!verifiedState || verifiedState.provider !== provider || !verifiedState.userId) {
      return Response.redirect(`${redirectBase}?oauth=error&provider=${provider}&reason=invalid_state`, 302);
    }

    const callbackUri = `${url.origin}/api/oauth/callback/${provider}`;
    try {
      let accessToken = '';
      let refreshToken: string | null = null;
      let expiresIn = 3600;
      let accountEmail = String(verifiedState.userEmail || '');
      let scopes: string[] = provider === 'google' ? GOOGLE_SCOPES : MICROSOFT_SCOPES;

      if (provider === 'google') {
        const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: (env.GOOGLE_CLIENT_ID || '').trim(),
            client_secret: (env.GOOGLE_CLIENT_SECRET || '').trim(),
            redirect_uri: callbackUri,
            grant_type: 'authorization_code',
          }),
        });
        const tokenData = (await tokenResp.json().catch(() => ({}))) as any;
        if (!tokenResp.ok || !tokenData.access_token) {
          throw new Error(tokenData.error_description || tokenData.error || 'Google token exchange failed');
        }
        accessToken = tokenData.access_token;
        refreshToken = tokenData.refresh_token || null;
        expiresIn = Number(tokenData.expires_in) || 3600;
        if (typeof tokenData.scope === 'string') scopes = tokenData.scope.split(' ').filter(Boolean);

        const profileResp = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        const profile = (await profileResp.json().catch(() => ({}))) as any;
        if (profile?.email) accountEmail = String(profile.email);
      } else {
        const tenant = (env.MICROSOFT_TENANT_ID || 'common').trim();
        const tokenResp = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: (env.MICROSOFT_CLIENT_ID || '').trim(),
            client_secret: (env.MICROSOFT_CLIENT_SECRET || '').trim(),
            redirect_uri: callbackUri,
            grant_type: 'authorization_code',
            scope: MICROSOFT_SCOPES.join(' '),
          }),
        });
        const tokenData = (await tokenResp.json().catch(() => ({}))) as any;
        if (!tokenResp.ok || !tokenData.access_token) {
          throw new Error(tokenData.error_description || tokenData.error || 'Microsoft token exchange failed');
        }
        accessToken = tokenData.access_token;
        refreshToken = tokenData.refresh_token || null;
        expiresIn = Number(tokenData.expires_in) || 3600;
        if (typeof tokenData.scope === 'string') scopes = tokenData.scope.split(' ').filter(Boolean);

        const meResp = await fetch('https://graph.microsoft.com/v1.0/me', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        const me = (await meResp.json().catch(() => ({}))) as any;
        if (me?.mail || me?.userPrincipalName) accountEmail = String(me.mail || me.userPrincipalName);
      }

      const existing = await getUserConnection(env, String(verifiedState.userId), provider);
      const accessEnc = await encryptToken(accessToken, cfg.encKey);
      const refreshEnc = refreshToken
        ? await encryptToken(refreshToken, cfg.encKey)
        : existing?.refresh_token_enc || null;

      await upsertUserConnection(env, {
        user_id: String(verifiedState.userId),
        provider,
        account_email: accountEmail,
        scopes,
        access_token_enc: accessEnc,
        refresh_token_enc: refreshEnc,
        expires_at: new Date(Date.now() + expiresIn * 1000).toISOString(),
      });

      const returnTo =
        typeof verifiedState.returnTo === 'string' && verifiedState.returnTo.startsWith('/')
          ? `${url.origin}${verifiedState.returnTo}`
          : redirectBase;
      const sep = returnTo.includes('?') ? '&' : '?';
      return Response.redirect(
        `${returnTo}${sep}oauth=connected&provider=${provider}&account=${encodeURIComponent(accountEmail)}`,
        302
      );
    } catch (err: any) {
      return Response.redirect(
        `${redirectBase}?oauth=error&provider=${provider}&reason=${encodeURIComponent(err?.message || 'callback_failed')}`,
        302
      );
    }
  }

  // All remaining endpoints require a valid Supabase JWT
  if (!cfg.vaultReady) {
    return jsonResponse(
      {
        error: 'SutraFlow OAuth Vault is not configured yet. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and OAUTH_ENCRYPTION_KEY via wrangler secret put.',
        code: 'VAULT_NOT_CONFIGURED',
      },
      503
    );
  }

  const user = await verifySupabaseJwt(request, env);
  if (!user) {
    return jsonResponse({ error: 'Unauthorized. Sign in to SutraFlow first.' }, 401);
  }

  // 3. POST /api/oauth/start — generate signed OAuth consent URL
  if (url.pathname === '/api/oauth/start' && request.method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { provider?: string; returnTo?: string };
    const provider = String(body.provider || '').toLowerCase() as ProviderId;
    if (provider !== 'google' && provider !== 'microsoft') {
      return jsonResponse({ error: 'Provider must be "google" or "microsoft".' }, 400);
    }

    if (provider === 'google' && !cfg.googleConfigured) {
      return jsonResponse({ error: 'Google OAuth is not configured yet (set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET).' }, 503);
    }
    if (provider === 'microsoft' && !cfg.microsoftConfigured) {
      return jsonResponse({ error: 'Microsoft OAuth is not configured yet (set MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET).' }, 503);
    }

    const state = await signState(
      {
        userId: user.id,
        userEmail: user.email,
        provider,
        returnTo: body.returnTo || '/email/settings',
        exp: Date.now() + 10 * 60 * 1000,
      },
      cfg.encKey
    );

    const redirectUri = `${url.origin}/api/oauth/callback/${provider}`;
    let authUrl = '';

    if (provider === 'google') {
      const params = new URLSearchParams({
        client_id: (env.GOOGLE_CLIENT_ID || '').trim(),
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: GOOGLE_SCOPES.join(' '),
        access_type: 'offline',
        prompt: 'consent',
        include_granted_scopes: 'true',
        state,
      });
      authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
    } else {
      const tenant = (env.MICROSOFT_TENANT_ID || 'common').trim();
      const params = new URLSearchParams({
        client_id: (env.MICROSOFT_CLIENT_ID || '').trim(),
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: MICROSOFT_SCOPES.join(' '),
        response_mode: 'query',
        prompt: 'select_account',
        state,
      });
      authUrl = `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize?${params}`;
    }

    return jsonResponse({ authUrl, provider });
  }

  // 4. DELETE /api/oauth/connections/:provider — disconnect user's provider
  const delMatch = url.pathname.match(/^\/api\/oauth\/connections\/(google|microsoft)$/);
  if (delMatch && request.method === 'DELETE') {
    const provider = delMatch[1] as ProviderId;
    await supabaseRest(
      env,
      `user_oauth_connections?user_id=eq.${encodeURIComponent(user.id)}&provider=eq.${provider}`,
      { method: 'DELETE' }
    );
    return jsonResponse({ disconnected: true, provider });
  }

  // 5. POST /api/tools/execute — execute an authenticated provider tool
  if (url.pathname === '/api/tools/execute' && request.method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { tool?: string; input?: Record<string, any> };
    const tool = String(body.tool || '').trim();
    const input = (body.input && typeof body.input === 'object') ? body.input : {};

    const provider: ProviderId | null = tool.startsWith('google.')
      ? 'google'
      : tool.startsWith('microsoft.')
        ? 'microsoft'
        : null;

    if (!provider) {
      return jsonResponse({ error: `Unknown tool "${tool}". Expected google.* or microsoft.*` }, 400);
    }

    const conn = await getUserConnection(env, user.id, provider);
    if (!conn) {
      return jsonResponse(
        {
          error: `No ${provider} account connected. Connect ${provider} in Email Settings first.`,
          code: 'PROVIDER_NOT_CONNECTED',
          provider,
        },
        401
      );
    }

    try {
      const accessToken = await getValidAccessToken(env, conn);
      const output =
        provider === 'google'
          ? await executeGoogleTool(accessToken, tool, input)
          : await executeMicrosoftTool(accessToken, tool, input);
      return jsonResponse({ ok: true, provider, account: conn.account_email, tool, output });
    } catch (err: any) {
      return jsonResponse({ ok: false, error: err?.message || 'Tool execution failed' }, 502);
    }
  }

  return jsonResponse({ error: 'Unknown OAuth pipeline endpoint' }, 404);
}
