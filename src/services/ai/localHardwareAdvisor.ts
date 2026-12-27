/**
 * Local Hardware & Inference Engine Advisor (Universal — Rule #12)
 *
 * Auto-detects any local OpenAI-compatible inference engine (Ollama, LM Studio, vLLM)
 * across NVIDIA, AMD, Intel, Apple Silicon, and CPU setups.
 * Eliminates Turn-1 cold-start stalls via lightweight Ollama keep-alive pre-warming.
 */

export type LocalBackendKind = 'ollama' | 'lmstudio' | 'vllm' | 'none';

export interface LocalModelProfile {
  name: string;
  sizeGB?: number;
  kind: 'chat' | 'embedding';
  tier: 'flagship' | 'balanced' | 'fast' | 'embedding';
}

export interface LocalEngineStatus {
  connected: boolean;
  backend: LocalBackendKind;
  openaiBaseUrl: string | null;
  nativeBaseUrl: string | null;
  latencyMs: number;
  chatModels: LocalModelProfile[];
  embeddingModels: LocalModelProfile[];
  recommendedChatModel: string | null;
  recommendedEmbeddingModel: string | null;
  warmedModel: string | null;
  checkedAt: string;
}

const EMBEDDING_RE = /embed|bge-|e5-|minilm|nomic-embed|mxbai-embed/i;

const CHAT_PREFERENCE_PATTERNS: RegExp[] = [
  /^sutraflow-director:4090$/i,
  /^qwen4-fable/i,
  /^qwen4/i,
  /^qwen3/i,
  /^qwen2\.5/i,
  /^llama-?3\.[1-9]/i,
  /^deepseek-r1/i,
  /^gemma-?3/i,
  /^mistral/i,
];

function classifyModel(name: string, sizeBytes?: number): LocalModelProfile {
  const sizeGB = sizeBytes ? Number((sizeBytes / 1024 ** 3).toFixed(2)) : undefined;
  if (EMBEDDING_RE.test(name)) {
    return { name, sizeGB, kind: 'embedding', tier: 'embedding' };
  }
  const tier: LocalModelProfile['tier'] =
    (sizeGB !== undefined && sizeGB >= 18) || /32b|35b|70b|4090|fable/i.test(name)
      ? 'flagship'
      : (sizeGB !== undefined && sizeGB >= 7) || /14b|12b|8b|7b/i.test(name)
      ? 'balanced'
      : 'fast';
  return { name, sizeGB, kind: 'chat', tier };
}

export function pickRecommendedChatModel(
  models: LocalModelProfile[],
  preferred?: string | null
): string | null {
  const chat = models.filter(m => m.kind === 'chat');
  if (chat.length === 0) return null;
  if (preferred && chat.some(m => m.name === preferred)) return preferred;

  for (const pat of CHAT_PREFERENCE_PATTERNS) {
    const found = chat.find(m => pat.test(m.name));
    if (found) return found.name;
  }
  return chat[0].name;
}

let cachedStatus: LocalEngineStatus | null = null;
let lastProbeMs = 0;
const PROBE_TTL_MS = 60_000;

export async function probeLocalEngine(force = false): Promise<LocalEngineStatus> {
  if (!force && cachedStatus && Date.now() - lastProbeMs < PROBE_TTL_MS) {
    return cachedStatus;
  }

  const host =
    typeof window !== 'undefined' && window.location.hostname
      ? window.location.hostname
      : '127.0.0.1';

  const candidates: Array<{
    backend: LocalBackendKind;
    probeUrl: string;
    openaiBaseUrl: string;
    nativeBaseUrl: string | null;
    parse: (data: any) => LocalModelProfile[];
  }> = [
    {
      backend: 'ollama',
      probeUrl: '/api/ollama/api/tags',
      openaiBaseUrl: '/api/ollama/v1',
      nativeBaseUrl: '/api/ollama',
      parse: (d) =>
        Array.isArray(d?.models)
          ? d.models.map((m: any) => classifyModel(m?.name || '', m?.size)).filter((m: LocalModelProfile) => m.name)
          : [],
    },
    {
      backend: 'ollama',
      probeUrl: 'http://127.0.0.1:11434/api/tags',
      openaiBaseUrl: 'http://127.0.0.1:11434/v1',
      nativeBaseUrl: 'http://127.0.0.1:11434',
      parse: (d) =>
        Array.isArray(d?.models)
          ? d.models.map((m: any) => classifyModel(m?.name || '', m?.size)).filter((m: LocalModelProfile) => m.name)
          : [],
    },
    {
      backend: 'ollama',
      probeUrl: `http://${host}:11434/api/tags`,
      openaiBaseUrl: `http://${host}:11434/v1`,
      nativeBaseUrl: `http://${host}:11434`,
      parse: (d) =>
        Array.isArray(d?.models)
          ? d.models.map((m: any) => classifyModel(m?.name || '', m?.size)).filter((m: LocalModelProfile) => m.name)
          : [],
    },
    {
      backend: 'lmstudio',
      probeUrl: 'http://127.0.0.1:1234/v1/models',
      openaiBaseUrl: 'http://127.0.0.1:1234/v1',
      nativeBaseUrl: null,
      parse: (d) =>
        Array.isArray(d?.data)
          ? d.data.map((m: any) => classifyModel(m?.id || '')).filter((m: LocalModelProfile) => m.name)
          : [],
    },
    {
      backend: 'vllm',
      probeUrl: 'http://127.0.0.1:8000/v1/models',
      openaiBaseUrl: 'http://127.0.0.1:8000/v1',
      nativeBaseUrl: null,
      parse: (d) =>
        Array.isArray(d?.data)
          ? d.data.map((m: any) => classifyModel(m?.id || '')).filter((m: LocalModelProfile) => m.name)
          : [],
    },
  ];

  for (const c of candidates) {
    const start = Date.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1800);
      const res = await fetch(c.probeUrl, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) continue;

      const data = await res.json();
      const allModels = c.parse(data);
      if (allModels.length === 0) continue;

      const chatModels = allModels.filter(m => m.kind === 'chat');
      const embeddingModels = allModels.filter(m => m.kind === 'embedding');
      const saved =
        typeof localStorage !== 'undefined' ? localStorage.getItem('genieflow_local_model') : null;
      const recommendedChatModel = pickRecommendedChatModel(allModels, saved);
      const recommendedEmbeddingModel = embeddingModels[0]?.name || null;

      const status: LocalEngineStatus = {
        connected: true,
        backend: c.backend,
        openaiBaseUrl: c.openaiBaseUrl,
        nativeBaseUrl: c.nativeBaseUrl,
        latencyMs: Date.now() - start,
        chatModels,
        embeddingModels,
        recommendedChatModel,
        recommendedEmbeddingModel,
        warmedModel: cachedStatus?.warmedModel || null,
        checkedAt: new Date().toISOString(),
      };

      cachedStatus = status;
      lastProbeMs = Date.now();
      try {
        localStorage.setItem('genieflow_local_gpu_url', c.openaiBaseUrl);
        if (recommendedChatModel && !saved) {
          localStorage.setItem('genieflow_local_model', recommendedChatModel);
        }
        if (typeof window !== 'undefined') {
          (window as any).__SUTRAFLOW_LOCAL_GPU__ = status;
        }
      } catch {}
      return status;
    } catch {
      // Try next local candidate
    }
  }

  const offline: LocalEngineStatus = {
    connected: false,
    backend: 'none',
    openaiBaseUrl: null,
    nativeBaseUrl: null,
    latencyMs: 0,
    chatModels: [],
    embeddingModels: [],
    recommendedChatModel: null,
    recommendedEmbeddingModel: null,
    warmedModel: null,
    checkedAt: new Date().toISOString(),
  };
  cachedStatus = offline;
  lastProbeMs = Date.now();
  if (typeof window !== 'undefined') {
    (window as any).__SUTRAFLOW_LOCAL_GPU__ = offline;
  }
  return offline;
}

/**
 * Non-blocking VRAM keep-alive pre-warm for Ollama so Turn-1 has zero cold-load stall.
 * Uses keep_alive: "30m" with an empty prompt (official Ollama zero-token preload API).
 */
export async function warmLocalModel(
  modelName?: string,
  keepAlive: string = '30m'
): Promise<boolean> {
  const status = await probeLocalEngine();
  if (!status.connected || status.backend !== 'ollama' || !status.nativeBaseUrl) {
    return false;
  }
  const target = modelName || status.recommendedChatModel;
  if (!target) return false;
  if (status.warmedModel === target) return true;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    const res = await fetch(`${status.nativeBaseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: target, prompt: '', keep_alive: keepAlive, stream: false }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      status.warmedModel = target;
      cachedStatus = status;
      if (typeof window !== 'undefined') {
        (window as any).__SUTRAFLOW_LOCAL_GPU__ = status;
      }
      console.log(`🔥 [LocalGPU] Pre-warmed "${target}" (${keepAlive} VRAM keep-alive) on ${status.nativeBaseUrl}`);
      return true;
    }
  } catch {
    // Non-fatal: first request will still load the model normally
  }
  return false;
}

export function getCachedLocalEngineStatus(): LocalEngineStatus | null {
  return cachedStatus;
}
