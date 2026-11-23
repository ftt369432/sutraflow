/**
 * Gemini Resilience & Proxy Helper
 * ============================================================================
 * 1. Shared sticky cooldown map across Agent HQ, Workbench, and GeminiSuperTools
 *    so a 429 rate-limited model (e.g. gemini-3-flash-preview) is demoted for 60s
 *    instead of hammering it and wasting 6-7s on every subsequent turn.
 * 2. Server-side Vite proxy routing (/api/gemini) so API keys stay off browser
 *    query strings and DevTools console logs whenever running via local Vite.
 * ============================================================================
 */

interface CooldownEntry {
  until: number;
  reason: string;
}

const modelCooldowns = new Map<string, CooldownEntry>();

export function markGeminiModelCooldown(
  model: string,
  statusOrReason: number | string,
  durationMs?: number
): void {
  const status = typeof statusOrReason === 'number' ? statusOrReason : 429;
  const ttl = durationMs ?? (status === 404 ? 30 * 60_000 : status === 429 ? 65_000 : 30_000);
  modelCooldowns.set(model, {
    until: Date.now() + ttl,
    reason: String(statusOrReason)
  });
}

export function isGeminiModelCoolingDown(model: string): boolean {
  const entry = modelCooldowns.get(model);
  if (!entry) return false;
  if (Date.now() >= entry.until) {
    modelCooldowns.delete(model);
    return false;
  }
  return true;
}

export function getGeminiCooldownRemainingMs(model: string): number {
  const entry = modelCooldowns.get(model);
  if (!entry) return 0;
  return Math.max(0, entry.until - Date.now());
}

/**
 * Reorders candidate models so healthy (non-cooling-down) models are tried first,
 * while preserving original priority order within each group.
 * If every candidate is cooling down, returns them sorted by earliest expiry.
 */
export function orderGeminiModelsByHealth(candidates: string[]): string[] {
  const unique = Array.from(new Set(candidates.filter(Boolean)));
  const healthy: string[] = [];
  const cooling: string[] = [];

  for (const m of unique) {
    if (isGeminiModelCoolingDown(m)) {
      cooling.push(m);
    } else {
      healthy.push(m);
    }
  }

  cooling.sort((a, b) => getGeminiCooldownRemainingMs(a) - getGeminiCooldownRemainingMs(b));
  return [...healthy, ...cooling];
}

export function normalizeGeminiModelId(rawModel?: string | null): string {
  const raw = (rawModel || '').trim();
  if (!raw) return 'gemini-3-flash-preview';
  if (raw === 'gemini-2.5-pro' || raw === 'gemini-3-pro-preview') {
    return 'gemini-3.1-pro-preview';
  }
  if (/^(gemini-2\.0|gemini-1\.5|gemini-3\.8-flash)/.test(raw) || !raw.startsWith('gemini-')) {
    return 'gemini-3-flash-preview';
  }
  return raw;
}

/**
 * Returns true when running against SutraFlow's local Vite dev server where
 * /api/gemini/* middleware injects the server-side API key cleanly.
 */
export function shouldUseLocalGeminiProxy(): boolean {
  if (typeof window === 'undefined') return false;
  const proto = window.location?.protocol || '';
  const host = window.location?.hostname || '';
  return (proto === 'http:' || proto === 'https:') && (host === 'localhost' || host === '127.0.0.1');
}

export function buildGeminiOpenAIChatUrl(): string {
  return shouldUseLocalGeminiProxy()
    ? '/api/gemini/v1beta/openai/chat/completions'
    : 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
}

export function buildGeminiNativeGenerateUrl(model: string, apiKey: string): string {
  if (shouldUseLocalGeminiProxy()) {
    return `/api/gemini/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  }
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
}

export function buildGeminiProxyHeaders(apiKey: string, useBearer = false): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (shouldUseLocalGeminiProxy()) {
    // Pass via header (never URL query string!) so Vite proxy can forward if .env lacks key
    if (apiKey) headers['x-gemini-api-key'] = apiKey;
  } else if (useBearer && apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }
  return headers;
}
