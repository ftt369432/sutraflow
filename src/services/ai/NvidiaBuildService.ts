/**
 * NvidiaBuildService.ts
 *
 * Direct NVIDIA Build (NIM) client: OpenAI-compatible chat completions at
 * integrate.api.nvidia.com with a user-selectable model. The model list is
 * fetched live from the catalog and falls back to a curated chat-model list.
 *
 * In dev the browser calls the Vite proxy (/api/nvidia) to avoid CORS; packaged
 * builds call the gateway directly.
 */

import { sanitizeTokenDegeneration } from '../../utils/deliverableUnwrapper';
import { supabase } from '../../lib/supabase';

export interface NvidiaModelInfo {
  id: string;
  label: string;
  note: string;
}

export interface NvidiaCompletionOptions {
  model?: string;
  system?: string;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  onToken?: (token: string) => void;
  onProgress?: (status: string) => void;
}

const DIRECT_URL = 'https://integrate.api.nvidia.com/v1';
const MODEL_STORAGE_KEY = 'sutraflow_nvidia_model';
const KEY_STORAGE_KEY = 'sutraflow_nvidia_key';
const DEFAULT_MODEL = 'nvidia/nemotron-3.5-lightning-30b-a3b';

/** Curated chat models verified against the live NVIDIA catalog (200 OK sub-second). */
export const NVIDIA_CURATED_MODELS: NvidiaModelInfo[] = [
  { id: 'nvidia/nemotron-3.5-lightning-30b-a3b', label: 'Nemotron 3.5 Lightning 30B', note: 'Fast reasoning (Sovereign Default)' },
  { id: 'nvidia/nemotron-3-ultra-550b-a55b', label: 'Nemotron 3 Ultra 550B', note: 'Deepest reasoning, 550B' },
  { id: 'nvidia/nemotron-3.5-super-vl-120b-a12b', label: 'Nemotron 3.5 Super VL 120B', note: '120B Vision-Language & Drafting' },
  { id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning', label: 'Nemotron 3 Nano Omni 30B', note: 'Fast omni reasoning & triage' },
  { id: 'nvidia/nemotron-3.5-bolt-e4b', label: 'Nemotron 3.5 Bolt E4B', note: 'Sub-400ms ultra-fast utility' },
  { id: 'meta/llama-3.2-90b-vision-instruct', label: 'Llama 3.2 90B Vision Instruct', note: 'Vision & Multimodal Instruction' },
];

const RETIRED_NVIDIA_MODELS = new Set([
  'nvidia/nemotron-nano-3-30b-a3b',
  'nvidia/nemotron-3-super-120b-a12b',
  'nvidia/llama-3.1-nemotron-70b-instruct',
  'nvidia/llama-3.1-nemotron-ultra-253b-v1',
  'deepseek-ai/deepseek-v4.1-flash',
  'mistralai/mistral-large-4-1t-a52b',
  'meta/llama-3.3-70b-instruct',
  'deepseek-ai/deepseek-v3.2',
]);

const NON_CHAT_PATTERN = /embed|safety|guard|reward|parse|rerank|clip|vision-only|retriev/i;

function labelFromId(id: string): string {
  return id.split('/').pop() || id;
}

export class NvidiaBuildService {
  private static instance: NvidiaBuildService;
  private cachedKey = '';
  private cachedModels: NvidiaModelInfo[] | null = null;

  private constructor() {}

  public static getInstance(): NvidiaBuildService {
    if (!NvidiaBuildService.instance) NvidiaBuildService.instance = new NvidiaBuildService();
    return NvidiaBuildService.instance;
  }

  private get baseUrl(): string {
    if (
      typeof window !== 'undefined' &&
      window.location?.origin &&
      window.location.origin !== 'null' &&
      !window.location.origin.startsWith('file:')
    ) {
      return `${window.location.origin}/api/nvidia`;
    }
    return 'http://127.0.0.1:3001/api/nvidia';
  }

  /** Key from BYOK localStorage override only (server-side NVIDIA_API_KEY is never bundled into public browser JS). */
  public getApiKey(): string {
    if (this.cachedKey) return this.cachedKey;
    const fromStorage = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY_STORAGE_KEY) || '' : '';
    return fromStorage;
  }

  public async resolveApiKey(): Promise<string> {
    if (this.cachedKey) return this.cachedKey;
    const bridge = typeof window !== 'undefined' ? (window as any).electronBridge : undefined;
    if (bridge?.system?.getSecret) {
      try {
        const secret = await bridge.system.getSecret('NVIDIA_API_KEY');
        if (secret) {
          this.cachedKey = secret;
          return secret;
        }
      } catch {
        // fall through to BYOK / Supabase session JWT
      }
    }
    const byok = this.getApiKey();
    if (byok) return byok;
    // Authenticate to our Cloudflare /api/nvidia/* proxy using the signed-in user's Supabase JWT
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (token) return token;
    } catch {
      // Offline / unauthenticated fallback
    }
    return '';
  }

  public setApiKey(key: string): void {
    this.cachedKey = '';
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY_STORAGE_KEY, key.trim());
    this.cachedModels = null;
  }

  public getSelectedModel(): string {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(MODEL_STORAGE_KEY) : null;
    if (stored && stored.includes('nemotron-3-super-120b')) {
      return DEFAULT_MODEL;
    }
    return stored || (import.meta.env?.VITE_NVIDIA_NEMOTRON_MODEL as string | undefined)?.trim() || DEFAULT_MODEL;
  }

  public setSelectedModel(modelId: string): void {
    if (typeof localStorage !== 'undefined') localStorage.setItem(MODEL_STORAGE_KEY, modelId);
  }

  /** Chat-completions endpoint for callers that need raw access (e.g. the ReAct tool loop). */
  public getChatUrl(): string {
    return `${this.baseUrl}/chat/completions`;
  }

  /** Direct NVIDIA API endpoint bypassing local Vite proxy when dev server blips. */
  public getDirectChatUrl(): string {
    return '/api/nvidia/chat/completions';
  }

  public authHeaders(apiKey: string = this.getApiKey()): Record<string, string> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    return headers;
  }

  /** Live catalog (chat-capable models only); curated list first, then any additional live models. */
  public async listModels(forceRefresh = false): Promise<NvidiaModelInfo[]> {
    if (this.cachedModels && !forceRefresh) return this.cachedModels;
    try {
      const apiKey = await this.resolveApiKey();
      const res = await fetch(`${this.baseUrl}/models`, { headers: this.authHeaders(apiKey) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      const liveIds: string[] = (body.data || []).map((m: { id: string }) => m.id).filter((id: string) => !NON_CHAT_PATTERN.test(id));
      const liveSet = new Set(liveIds);
      const curated = NVIDIA_CURATED_MODELS.filter((m) => liveSet.has(m.id));
      const curatedIds = new Set(curated.map((m) => m.id));
      const extras = liveIds
        .filter((id) => !curatedIds.has(id))
        .sort()
        .map((id) => ({ id, label: labelFromId(id), note: 'NVIDIA Build catalog' }));
      this.cachedModels = [...curated, ...extras];
    } catch {
      this.cachedModels = NVIDIA_CURATED_MODELS;
    }
    return this.cachedModels;
  }

  public async checkHealth(): Promise<{ online: boolean; message: string }> {
    try {
      const apiKey = await this.resolveApiKey();
      const res = await fetch(`${this.baseUrl}/models`, { headers: this.authHeaders(apiKey) });
      if (res.ok) return { online: true, message: 'NVIDIA Build connected' };
      return { online: false, message: res.status === 401 || res.status === 403 ? 'NVIDIA API key rejected' : `NVIDIA Build HTTP ${res.status}` };
    } catch {
      return { online: false, message: 'NVIDIA Build unreachable' };
    }
  }

  /** Accepts a real NVIDIA model id; "nano"/"fast" use the small triage model; anything else uses the selected model. */
  private resolveModel(model?: string): string {
    if (model === 'nano' || model === 'fast') return 'nvidia/nemotron-3.5-bolt-e4b';
    if (model && model.includes('/') && !/^(gemini|gpt-|claude)/i.test(model)) {
      if (RETIRED_NVIDIA_MODELS.has(model)) return DEFAULT_MODEL;
      return model;
    }
    const selected = this.getSelectedModel();
    if (RETIRED_NVIDIA_MODELS.has(selected)) {
      this.setSelectedModel(DEFAULT_MODEL);
      return DEFAULT_MODEL;
    }
    return selected;
  }

  public async generateText(prompt: string, options: NvidiaCompletionOptions = {}): Promise<string> {
    const apiKey = await this.resolveApiKey();
    const model = this.resolveModel(options.model);
    const stream = options.stream ?? Boolean(options.onToken);
    const messages = [
      ...(options.system ? [{ role: 'system', content: options.system }] : []),
      { role: 'user', content: prompt },
    ];

    options.onProgress?.(`Connecting to NVIDIA Build (${labelFromId(model)})...`);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 300000);

    try {
      let response: Response;
      try {
        response = await fetch(`${this.baseUrl}/chat/completions`, {
          method: 'POST',
          headers: this.authHeaders(apiKey),
          signal: controller.signal,
          body: JSON.stringify({
            model,
            messages,
            temperature: options.temperature ?? 0.2,
            max_tokens: options.maxTokens ?? 8192,
            stream,
          }),
        });
      } catch (proxyErr: any) {
        // If dev proxy blipped or connection reset, fallback directly to NVIDIA cloud API
        if (apiKey && this.baseUrl !== DIRECT_URL) {
          console.warn('⚡ Dev proxy blipped. Retrying directly with NVIDIA Cloud endpoint...');
          response = await fetch(`${DIRECT_URL}/chat/completions`, {
            method: 'POST',
            headers: this.authHeaders(apiKey),
            signal: controller.signal,
            body: JSON.stringify({
              model,
              messages,
              temperature: options.temperature ?? 0.2,
              max_tokens: options.maxTokens ?? 8192,
              stream,
            }),
          });
        } else {
          throw proxyErr;
        }
      }

      if (!response.ok) {
        if ((response.status === 404 || response.status === 410) && model !== DEFAULT_MODEL) {
          console.warn(`⚠️ NVIDIA model "${model}" returned ${response.status}; auto-recovering with ${DEFAULT_MODEL}...`);
          this.setSelectedModel(DEFAULT_MODEL);
          return this.generateText(prompt, { ...options, model: DEFAULT_MODEL });
        }
        const detail = (await response.text().catch(() => '')).slice(0, 300);
        throw new Error(`NVIDIA Build error ${response.status} (${model}): ${detail}`);
      }

      if (stream && response.body) {
        return sanitizeTokenDegeneration(await this.readStream(response.body, options));
      }

      const data = await response.json();
      const msg = data.choices?.[0]?.message;
      const reasoning = (msg?.reasoning_content || msg?.reasoning || '').trim();
      let content = (msg?.content || data.choices?.[0]?.text || '').trim();
      if (reasoning && !content.includes('<think>')) {
        content = `<think>\n${reasoning}\n</think>\n\n${content}`;
      }
      return sanitizeTokenDegeneration(content);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private async readStream(body: ReadableStream<Uint8Array>, options: NvidiaCompletionOptions): Promise<string> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';
    let inReasoning = false;
    let reasoningClosed = false;
    const emit = (t: string) => {
      fullText += t;
      options.onToken?.(t);
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data: ') || trimmed === 'data: [DONE]') continue;
        try {
          const delta = JSON.parse(trimmed.slice(6)).choices?.[0]?.delta;
          const reasoning = delta?.reasoning_content || delta?.reasoning || '';
          if (reasoning) {
            if (!inReasoning) {
              inReasoning = true;
              emit('<think>\n');
            }
            emit(reasoning);
          }
          if (delta?.content) {
            if (inReasoning && !reasoningClosed) {
              reasoningClosed = true;
              inReasoning = false;
              emit('\n</think>\n\n');
            }
            emit(delta.content);
          }
        } catch {
          // skip malformed chunk
        }
      }
    }
    return fullText;
  }
}

export const nvidiaBuild = NvidiaBuildService.getInstance();
