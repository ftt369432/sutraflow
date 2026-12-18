# SutraFlow Private OAuth Pipeline Setup (Cloudflare Workers + Supabase)

This self-hosted pipeline replaces Arcade with your own zero-fee, AES-256-GCM encrypted per-user OAuth token vault on Cloudflare Workers + Supabase.

## 1. Run the Supabase SQL Migration (once)
Open your **Supabase Dashboard → SQL Editor** and run:
- `supabase/migrations/20261218_user_oauth_connections.sql`

## 2. Configure Cloudflare Worker Secrets
In `C:\00 apps\sutraflow`, set these secrets via Wrangler:

```powershell
# 1) Supabase project URL & Service Role key (from Supabase Settings -> API)
pnpm dlx wrangler secret put SUPABASE_URL
pnpm dlx wrangler secret put SUPABASE_SERVICE_ROLE_KEY

# 2) Strong 32+ char random encryption key for AES-256-GCM token encryption
pnpm dlx wrangler secret put OAUTH_ENCRYPTION_KEY

# 3) Google OAuth App (from Google Cloud Console -> APIs & Services -> Credentials)
# Authorized redirect URI: https://sutraflow.us/api/oauth/callback/google
pnpm dlx wrangler secret put GOOGLE_CLIENT_ID
pnpm dlx wrangler secret put GOOGLE_CLIENT_SECRET

# 4) Optional: Microsoft OAuth App (from Azure Portal -> App Registrations)
# Authorized redirect URI: https://sutraflow.us/api/oauth/callback/microsoft
pnpm dlx wrangler secret put MICROSOFT_CLIENT_ID
pnpm dlx wrangler secret put MICROSOFT_CLIENT_SECRET
```

## 3. Deploy
```powershell
cd "C:\00 apps\sutraflow"
pnpm run build
pnpm dlx wrangler deploy
```

## 4. Available Endpoints & Tools
- `GET /api/oauth/status` — Check configured providers and the signed-in user's connections.
- `POST /api/oauth/start` — Start Google or Microsoft OAuth flow (requires Supabase JWT).
- `DELETE /api/oauth/connections/:provider` — Disconnect a provider (requires Supabase JWT).
- `POST /api/tools/execute` — Execute authenticated tools (requires Supabase JWT):
  - `google.list_emails`, `google.get_email`, `google.send_email`, `google.list_calendar_events`
  - `microsoft.list_emails`, `microsoft.get_email`, `microsoft.send_email`, `microsoft.list_calendar_events`
