/**
 * LLMRouter.ts
 *
 * 3-Tier Sovereign Execution Router:
 * - Layer 1 / 2 Local GPU: Auto-detected local GPU & LLM server (Ollama, vLLM, LM Studio, Vite proxy) via HardwareLayerDetector
 * - Layer 3 Cloud Nebius: Nemotron Ultra / Nano with Zero-PHI scrubbing
 * - Layer 3 Cloud Fallback: AIServiceFactory (Gemini / Groq / NVIDIA) with Zero-PHI scrubbing
 *
 * Enforces Zero-PHI/PII egress protection: scrubs sensitive identifiers before external cloud calls and restores them after.
 */

import { zeroPhiShield, PhiTokenVault } from '../legal/ZeroPhiShield';
import { nvidiaBuild } from '../../ai/NvidiaBuildService';
import { AIServiceFactory } from '../../ai/aiServiceFactory';
import { hardwareLayerDetector, HardwareLayerStatus } from '../../ai/HardwareLayerDetector';
import { EngineLabel, nowMs, TraceFn } from './types';

export interface LLMRequest {
  prompt: string;
  system?: string;
  tier: 'fast' | 'reasoning';
  temperature?: number;
  maxTokens?: number;
  onToken?: (t: string) => void;
}

export interface LLMResponse {
  text: string;
  engine: EngineLabel;
  elapsedMs: number;
}

interface LocalCallOutcome {
  text: string;
  model: string;
  gpuName: string;
  endpoint: string;
}

const LOCAL_INFERENCE_TIMEOUT_MS = 90_000;

function getApiUrl(endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint)) {
    return endpoint;
  }
  const normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  if (typeof window !== 'undefined' && window.location?.origin && window.location.origin.startsWith('http')) {
    return `${window.location.origin}${normalized}`;
  }
  return `http://localhost:3000${normalized}`;
}

function createInferenceTimeout(ms: number): { signal: AbortSignal; cleanup: () => void } {
  if (typeof AbortSignal !== 'undefined' && typeof (AbortSignal as any).timeout === 'function') {
    return {
      signal: (AbortSignal as any).timeout(ms),
      cleanup: () => {}
    };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return {
    signal: controller.signal,
    cleanup: () => clearTimeout(timer)
  };
}

function cleanReasoningOutput(raw: string): string {
  if (!raw) return '';
  if (!raw.includes('<think>')) return raw.trim();
  const stripped = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  return stripped.length > 0 ? stripped : raw.replace(/<\/?think>/gi, '').trim();
}

export class LLMRouter {
  private static instance: LLMRouter;

  private constructor() {}

  public static getInstance(): LLMRouter {
    if (!LLMRouter.instance) {
      LLMRouter.instance = new LLMRouter();
    }
    return LLMRouter.instance;
  }

  /**
   * Checks whether an active local GPU inference server (Ollama, vLLM, LM Studio, or custom) is online.
   */
  public async checkLocalHealth(forceRefresh = false): Promise<boolean> {
    const status = await hardwareLayerDetector.detect(forceRefresh);
    return status.isLocalDaemonOnline;
  }

  /**
   * Main completion entry point with automatic Zero-PHI handling and 3-Tier Sovereign Layer routing.
   */
  public async complete(
    req: LLMRequest,
    sharedVault: PhiTokenVault,
    onTrace?: TraceFn
  ): Promise<LLMResponse> {
    const t0 = nowMs();
    const hwStatus = await hardwareLayerDetector.detect();

    // 1. Layer 1 / Layer 2 Local GPU execution when online (unless user explicitly forced cloud-first)
    if (hwStatus.isLocalDaemonOnline && hwStatus.layerMode !== 'cloud-first') {
      try {
        const localRes = await this.callLocal(req, hwStatus);
        const elapsedMs = Math.round(nowMs() - t0);
        onTrace?.({
          phase: 'Inference',
          title: `Local GPU Generation (${req.tier})`,
          detail: `Generated ${localRes.text.length} chars in ${elapsedMs}ms on ${localRes.gpuName} using model "${localRes.model}" (${localRes.endpoint}) — Zero Cloud Egress.`,
          status: 'done',
          engine: 'local-gpu',
          ms: elapsedMs
        });
        return { text: localRes.text, engine: 'local-gpu', elapsedMs };
      } catch (err: any) {
        console.warn('[LLMRouter] Local GPU inference failed, escalating to Sovereign Cloud:', err.message);
        hardwareLayerDetector.markLocalOffline();
        onTrace?.({
          phase: 'Inference',
          title: 'Local GPU Escalation to Cloud',
          detail: `${hwStatus.gpuName} daemon error (${err.message}). Escalating to Sovereign Cloud with Zero-PHI shielding.`,
          status: 'warn',
          engine: 'local-gpu'
        });
      }
    }

    // 2. Cloud Execution: Apply Zero-PHI Scrubbing
    const scrubbedPrompt = this.scrubWithVault(req.prompt, sharedVault);
    const scrubbedSystem = req.system ? this.scrubWithVault(req.system, sharedVault) : undefined;

    // Check Nebius / NVIDIA Build availability
    const nebiusKey = nvidiaBuild.getApiKey();
    if (nebiusKey) {
      const model = req.tier === 'reasoning' ? 'ultra' : 'nano';
      const engineLabel: EngineLabel = req.tier === 'reasoning' ? 'nebius-ultra' : 'nebius-nano';
      try {
        const cloudText = await nvidiaBuild.generateText(scrubbedPrompt, {
          model,
          system: scrubbedSystem,
          temperature: req.temperature ?? 0.2,
          maxTokens: req.maxTokens,
          onToken: req.onToken
        });

        // Restore PHI from vault
        const restoredText = zeroPhiShield.restore(cloudText, sharedVault);
        const elapsedMs = Math.round(nowMs() - t0);

        onTrace?.({
          phase: 'Inference',
          title: `Nebius Sovereign (${model})`,
          detail: `Generated ${restoredText.length} chars in ${elapsedMs}ms with Zero-PHI de-identification.`,
          status: 'done',
          engine: engineLabel,
          ms: elapsedMs
        });

        return { text: restoredText, engine: engineLabel, elapsedMs };
      } catch (err: any) {
        console.warn(`[LLMRouter] Nebius (${model}) failed, falling back to Sovereign Fallback:`, err.message);
      }
    }

    // 3. Resilient Fallback via AIServiceFactory (auto-selects best available provider: Groq / NVIDIA / Gemini)
    try {
      const ai = AIServiceFactory.getInstance();
      const combined = scrubbedSystem ? `${scrubbedSystem}\n\n${scrubbedPrompt}` : scrubbedPrompt;
      const fallbackText = await ai.generateText(combined, {
        temperature: req.temperature ?? 0.2
      });

      const restoredText = zeroPhiShield.restore(fallbackText, sharedVault);
      const elapsedMs = Math.round(nowMs() - t0);

      onTrace?.({
        phase: 'Inference',
        title: 'Sovereign Fallback',
        detail: `Generated ${restoredText.length} chars in ${elapsedMs}ms with Zero-PHI de-identification.`,
        status: 'done',
        engine: 'gemini',
        ms: elapsedMs
      });

      return { text: restoredText, engine: 'gemini', elapsedMs };
    } catch (err: any) {
      throw new Error(`All LLM execution tiers failed: ${err.message}`);
    }
  }

  private async callLocal(req: LLMRequest, status: HardwareLayerStatus): Promise<LocalCallOutcome> {
    const selectedModel = hardwareLayerDetector.selectBestLocalModel(status.installedModels, req.tier);
    const candidateModels = [
      selectedModel,
      ...status.installedModels.filter(m => m !== selectedModel)
    ].slice(0, 4);

    const messages = [
      ...(req.system ? [{ role: 'system', content: req.system }] : []),
      { role: 'user', content: req.prompt }
    ];

    const openAiUrl = status.activeEndpoint
      ? getApiUrl(`${status.activeEndpoint.replace(/\/+$/, '')}/chat/completions`)
      : getApiUrl('http://127.0.0.1:11434/v1/chat/completions');

    let lastError = 'Local GPU server unreachable';

    // Primary path: OpenAI-compatible /v1/chat/completions (works across Ollama, vLLM, LM Studio)
    for (const modelName of candidateModels) {
      const { signal, cleanup } = createInferenceTimeout(LOCAL_INFERENCE_TIMEOUT_MS);
      try {
        const res = await fetch(openAiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: modelName,
            messages,
            temperature: req.temperature ?? 0.2,
            max_tokens: req.maxTokens ?? 4096,
            stream: false
          }),
          signal
        });

        if (res.ok) {
          const data = await res.json();
          if (data?.offline === true) {
            throw new Error('Local daemon reported offline');
          }
          const rawContent =
            data?.choices?.[0]?.message?.content ||
            data?.message?.content ||
            data?.response ||
            '';
          const text = cleanReasoningOutput(rawContent);
          if (text) {
            req.onToken?.(text);
            return {
              text,
              model: modelName,
              gpuName: status.gpuName,
              endpoint: status.activeEndpoint || openAiUrl
            };
          }
        } else if (res.status === 404) {
          // Model may not exist under this exact tag or server only exposes native /api/chat
          lastError = `HTTP 404 for model "${modelName}" at ${openAiUrl}`;
          continue;
        } else {
          const errBody = await res.text().catch(() => '');
          lastError = `Local GPU HTTP ${res.status}: ${errBody.slice(0, 160)}`;
        }
      } catch (err: any) {
        lastError = err?.message || String(err);
        break;
      } finally {
        cleanup();
      }
    }

    // Fallback path: Native Ollama /api/chat endpoint
    const nativeChatCandidates = [
      ...(status.ollamaNativeBase ? [getApiUrl(`${status.ollamaNativeBase.replace(/\/+$/, '')}/api/chat`)] : []),
      getApiUrl('/api/chat')
    ];

    for (const chatUrl of Array.from(new Set(nativeChatCandidates))) {
      for (const modelName of candidateModels.slice(0, 2)) {
        const { signal, cleanup } = createInferenceTimeout(LOCAL_INFERENCE_TIMEOUT_MS);
        try {
          const res = await fetch(chatUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: modelName,
              messages,
              stream: false,
              options: {
                temperature: req.temperature ?? 0.2,
                num_ctx: 8192
              }
            }),
            signal
          });

          if (!res.ok) {
            lastError = `Ollama /api/chat HTTP ${res.status}`;
            continue;
          }

          const data = await res.json();
          if (data?.offline === true) {
            lastError = 'Ollama proxy reported offline';
            break;
          }

          const rawContent = data?.message?.content || data?.response || '';
          const text = cleanReasoningOutput(rawContent);
          if (text) {
            req.onToken?.(text);
            return {
              text,
              model: modelName,
              gpuName: status.gpuName,
              endpoint: chatUrl
            };
          }
        } catch (err: any) {
          lastError = err?.message || String(err);
          break;
        } finally {
          cleanup();
        }
      }
    }

    throw new Error(lastError);
  }

  private scrubWithVault(text: string, vault: PhiTokenVault): string {
    const res = zeroPhiShield.scrub(text);
    res.vault.replacements.forEach((orig, tok) => vault.replacements.set(tok, orig));
    res.vault.reverseReplacements.forEach((tok, orig) => vault.reverseReplacements.set(orig, tok));
    return res.scrubbedText;
  }
}

export const llmRouter = LLMRouter.getInstance();
