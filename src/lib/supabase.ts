import { createClient, SupabaseClient } from '@supabase/supabase-js';

const STORAGE_URL_KEY = 'sutraflow_supabase_url';
const STORAGE_ANON_KEY = 'sutraflow_supabase_anon_key';

export function getSupabaseConfig(): { url: string; anonKey: string; source: 'env' | 'local' | 'none' } {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (envUrl && envKey && !envUrl.includes('your-project')) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }
  try {
    const localUrl = (localStorage.getItem(STORAGE_URL_KEY) || '').trim();
    const localKey = (localStorage.getItem(STORAGE_ANON_KEY) || '').trim();
    if (localUrl && localKey) {
      return { url: localUrl, anonKey: localKey, source: 'local' };
    }
  } catch {}
  return { url: '', anonKey: '', source: 'none' };
}

export function isSupabaseConfigured(): boolean {
  const cfg = getSupabaseConfig();
  return Boolean(cfg.url && cfg.anonKey);
}

let client: SupabaseClient | null = null;

function buildClient(): SupabaseClient {
  const { url, anonKey } = getSupabaseConfig();
  if (url && anonKey) {
    return createClient(url, anonKey);
  }

  // Air-Gapped Local Fallback: Intercept fetch to return clean empty datasets locally
  // Prevents unresolvable DNS lookup errors (net::ERR_NAME_NOT_RESOLVED) in offline mode
  const localMockFetch: typeof fetch = async () => {
    return new Response(JSON.stringify([]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  class DummySocket {
    onopen: any = null;
    onclose: any = null;
    onerror: any = null;
    onmessage: any = null;
    readyState = 3; // CLOSED
    close() {}
    send() {}
  }

  return createClient('http://localhost:54321', 'sovereign-local-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: localMockFetch },
    realtime: {
      transport: DummySocket as any,
      params: { eventsPerSecond: 0 },
    },
  });
}

export function getSupabaseClient(): SupabaseClient {
  if (!client) {
    client = buildClient();
  }
  return client;
}

function normalizeSupabaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  return trimmed.replace(/\/rest\/v1$/i, '');
}

export function saveSupabaseConfig(url: string, anonKey: string): SupabaseClient {
  const cleanUrl = normalizeSupabaseUrl(url);
  const cleanKey = anonKey.trim();
  try {
    localStorage.setItem(STORAGE_URL_KEY, cleanUrl);
    localStorage.setItem(STORAGE_ANON_KEY, cleanKey);
  } catch {}
  client = createClient(cleanUrl, cleanKey);
  return client;
}

export function clearSupabaseConfig(): void {
  try {
    localStorage.removeItem(STORAGE_URL_KEY);
    localStorage.removeItem(STORAGE_ANON_KEY);
  } catch {}
  client = buildClient();
}

export async function testSupabaseConnection(
  url: string,
  anonKey: string
): Promise<{ ok: boolean; status: number; message: string }> {
  const cleanUrl = normalizeSupabaseUrl(url);
  const cleanKey = anonKey.trim();
  if (!/^https:\/\/.+\.supabase\.co/i.test(cleanUrl) && !/^https?:\/\//i.test(cleanUrl)) {
    return { ok: false, status: 0, message: 'Enter a valid https://...supabase.co Project URL.' };
  }
  if (cleanKey.length < 20) {
    return { ok: false, status: 0, message: 'Enter your Supabase anon / publishable key.' };
  }
  try {
    const res = await fetch(`${cleanUrl}/rest/v1/`, {
      headers: {
        apikey: cleanKey,
        Authorization: `Bearer ${cleanKey}`,
      },
    });
    if (res.ok || res.status === 200 || res.status === 404) {
      return { ok: true, status: res.status, message: 'Connected to Supabase Online Brain!' };
    }
    if (res.status === 401 || res.status === 403) {
      return { ok: false, status: res.status, message: 'Invalid Anon Key (HTTP 401/403).' };
    }
    return { ok: false, status: res.status, message: `Supabase responded with HTTP ${res.status}.` };
  } catch (err: any) {
    return { ok: false, status: 0, message: err?.message || 'Network error reaching Supabase.' };
  }
}

export const supabase = getSupabaseClient();
