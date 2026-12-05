/**
 * HardwareLayerDetector.ts
 * ============================================================================
 * SutraFlow 3-Tier Sovereign Hardware & GPU Layering Detector
 *
 * Automatically discovers ANY user's local GPU hardware and active local LLM
 * inference server (Ollama, vLLM, LM Studio, Vite proxy, or custom endpoint)
 * and orchestrates SutraFlow's 3-Tier Sovereign Layering System:
 *
 * - Layer 1 (`local-gpu` / Earth Sovereign):
 *   100% local GPU execution (NVIDIA RTX 4090 / CUDA, AMD ROCm, Apple Silicon)
 *   via Ollama (127.0.0.1:11434), vLLM (127.0.0.1:8000), LM Studio (127.0.0.1:1234),
 *   Vite proxy (/api/ollama/v1), or custom `genieflow_local_gpu_url`.
 *   Zero cloud egress; zero PHI leaves the machine.
 *
 * - Layer 2 (`hybrid` / Smart Layering):
 *   Uses Layer 1 local GPU when online for fast/private/routine turns and
 *   escalates ultra-reasoning turns to Cloud (with Zero-PHI scrubbing), or
 *   seamlessly takes over on local GPU if cloud connectivity drops.
 *
 * - Layer 3 (`cloud` / Sovereign Cloud):
 *   Cloud execution (NVIDIA Build Nemotron, Gemini, Groq, Claude) protected by
 *   Zero-PHI cryptographic scrubbing when no local GPU daemon is online or
 *   when the user explicitly selects cloud-first execution.
 * ============================================================================
 */

export type ExecutionLayerMode = 'auto-layered' | 'local-first' | 'cloud-first';

export type SovereignLayerId = 'local-gpu' | 'hybrid' | 'cloud';

export type LocalDaemonKind = 'ollama' | 'vllm' | 'lmstudio' | 'vite-proxy' | 'custom' | 'none';

export interface HardwareLayerStatus {
  /** Whether physical/accelerated GPU hardware or an active local GPU daemon was detected */
  hasLocalGpu: boolean;
  /** Whether a local OpenAI/Ollama-compatible LLM server responded within probe timeout */
  isLocalDaemonOnline: boolean;
  /** Human-readable GPU adapter description (e.g., "NVIDIA GeForce RTX 4090") */
  gpuName: string;
  /** Normalized hardware vendor ("nvidia" | "amd" | "apple" | "intel" | "unknown") */
  vendor: string;
  /** Detected VRAM in MB when reported by Electron hardware bridge */
  vramMb?: number;
  /** Active local inference server type */
  activeDaemon: LocalDaemonKind;
  /** Normalized OpenAI-compatible base URL (e.g., "http://127.0.0.1:11434/v1") */
  activeEndpoint: string;
  /** Native Ollama root URL when backed by Ollama (e.g., "http://127.0.0.1:11434") */
  ollamaNativeBase?: string;
  /** Exact model IDs installed on the active local daemon */
  installedModels: string[];
  /** Best model selected for fast/routine turns */
  recommendedFastModel: string;
  /** Best model selected for deep reasoning turns */
  recommendedReasoningModel: string;
  /** Resolved 3-Tier Sovereign Layer ("local-gpu" | "hybrid" | "cloud") */
  activeLayer: SovereignLayerId;
  /** User-configured execution preference */
  layerMode: ExecutionLayerMode;
  /** Timestamp (ms) when this status snapshot was captured */
  checkedAt: number;
}

interface ProbeCandidate {
  daemon: LocalDaemonKind;
  probeUrl: string;
  openAiBase: string;
  ollamaBase?: string;
  format: 'ollama-tags' | 'openai-models';
}

const HEALTHY_CACHE_TTL_MS = 30_000;
const OFFLINE_CACHE_TTL_MS = 60_000;
const PROBE_TIMEOUT_MS = 1500;
const DEFAULT_FALLBACK_MODEL = 'qwen2.5:7b';

const EMBEDDING_MODEL_PATTERN = /(?:embed|nomic-embed|mxbai-embed|bge-|all-minilm|arctic-embed|rerank)/i;

function safeGetStorageItem(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
  } catch {
    // Ignore storage access errors in sandboxed contexts
  }
  return null;
}

function safeSetStorageItem(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage write errors
  }
}

function createTimeoutSignal(ms: number): { signal: AbortSignal; cleanup: () => void } {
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

/**
 * Checks whether SutraFlow should prioritize Layer 1 Local GPU before Cloud.
 */
export function shouldPreferLocalGpu(): boolean {
  const provider = safeGetStorageItem('genieflow_ai_provider');
  const layerMode = safeGetStorageItem('sutraflow_layer_mode');
  return provider === 'private' || layerMode === 'local-first';
}

/**
 * Inspects WebGL unmasked renderer info in browser environments when Electron
 * native GPU telemetry is unavailable, allowing accurate identification of
 * NVIDIA RTX, AMD Radeon, or Apple Silicon GPUs without blocking the UI.
 */
function detectBrowserWebGlGpu(): { hasGpu: boolean; gpuName: string; vendor: string } {
  if (typeof document === 'undefined') {
    return { hasGpu: false, gpuName: 'None detected', vendor: 'unknown' };
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGLRenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);

    if (!gl) {
      return { hasGpu: false, gpuName: 'None detected', vendor: 'unknown' };
    }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rawRenderer = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    const rawVendor = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || '')
      : String(gl.getParameter(gl.VENDOR) || '');

    // Clean ANGLE wrapper format, e.g.:
    // "ANGLE (NVIDIA, NVIDIA GeForce RTX 4090 (0x00002684) Direct3D11 vs_5_0 ps_5_0, D3D11)"
    let cleanName = rawRenderer.trim();
    const angleMatch = cleanName.match(/^ANGLE\s*\([^,]+,\s*([^,(]+?)(?:\s*\(0x[0-9A-Fa-f]+\)|\s+Direct3D|\s*,)/i);
    if (angleMatch && angleMatch[1]) {
      cleanName = angleMatch[1].trim();
    }

    const combined = `${cleanName} ${rawVendor}`.toLowerCase();
    const isSoftwareRenderer = /swiftshader|llvmpipe|software|basic render driver/i.test(combined);

    let vendor = 'unknown';
    if (combined.includes('nvidia') || combined.includes('geforce') || combined.includes('rtx') || combined.includes('quadro')) {
      vendor = 'nvidia';
    } else if (combined.includes('amd') || combined.includes('radeon')) {
      vendor = 'amd';
    } else if (combined.includes('apple')) {
      vendor = 'apple';
    } else if (combined.includes('intel')) {
      vendor = 'intel';
    }

    const hasDiscreteOrSiliconGpu =
      !isSoftwareRenderer && (vendor === 'nvidia' || vendor === 'amd' || vendor === 'apple');

    return {
      hasGpu: hasDiscreteOrSiliconGpu,
      gpuName: cleanName || 'Generic Graphics Adapter',
      vendor
    };
  } catch {
    return { hasGpu: false, gpuName: 'None detected', vendor: 'unknown' };
  }
}

function normalizeOpenAiBase(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed.endsWith('/chat/completions')) {
    return trimmed.slice(0, -'/chat/completions'.length);
  }
  if (trimmed.endsWith('/v1')) {
    return trimmed;
  }
  return `${trimmed}/v1`;
}

function buildCustomCandidates(customUrl: string): ProbeCandidate[] {
  const trimmed = customUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return [];

  const openAiBase = normalizeOpenAiBase(trimmed);
  const rootWithoutV1 = openAiBase.endsWith('/v1') ? openAiBase.slice(0, -3) : trimmed;
  const candidates: ProbeCandidate[] = [];

  // If custom URL points at Ollama port or Vite ollama proxy, check /api/tags first
  if (trimmed.includes('11434') || trimmed.includes('/api/ollama')) {
    candidates.push({
      daemon: trimmed.startsWith('/') ? 'vite-proxy' : 'custom',
      probeUrl: `${rootWithoutV1}/api/tags`,
      openAiBase,
      ollamaBase: rootWithoutV1,
      format: 'ollama-tags'
    });
  }

  candidates.push({
    daemon: trimmed.startsWith('/') ? 'vite-proxy' : 'custom',
    probeUrl: `${openAiBase}/models`,
    openAiBase,
    ollamaBase: trimmed.includes('11434') || trimmed.includes('/api/ollama') ? rootWithoutV1 : undefined,
    format: 'openai-models'
  });

  return candidates;
}

export class HardwareLayerDetector {
  private static instance: HardwareLayerDetector;
  private cachedStatus: HardwareLayerStatus | null = null;
  private inflightDetect: Promise<HardwareLayerStatus> | null = null;
  private cachedBrowserGpu: { hasGpu: boolean; gpuName: string; vendor: string } | null = null;

  private constructor() {}

  public static getInstance(): HardwareLayerDetector {
    if (!HardwareLayerDetector.instance) {
      HardwareLayerDetector.instance = new HardwareLayerDetector();
    }
    return HardwareLayerDetector.instance;
  }

  public getLayerMode(): ExecutionLayerMode {
    const raw = safeGetStorageItem('sutraflow_layer_mode');
    if (raw === 'local-first' || raw === 'cloud-first' || raw === 'auto-layered') {
      return raw;
    }
    if (safeGetStorageItem('genieflow_ai_provider') === 'private') {
      return 'local-first';
    }
    return 'auto-layered';
  }

  public setLayerMode(mode: ExecutionLayerMode): void {
    safeSetStorageItem('sutraflow_layer_mode', mode);
    if (this.cachedStatus) {
      this.cachedStatus = {
        ...this.cachedStatus,
        layerMode: mode,
        activeLayer: this.resolveActiveLayer(this.cachedStatus.isLocalDaemonOnline, mode)
      };
    }
  }

  public shouldPreferLocalGpu(): boolean {
    return shouldPreferLocalGpu();
  }

  /**
   * Marks the cached daemon status as offline so subsequent calls re-probe or escalate cleanly.
   */
  public markLocalOffline(): void {
    if (this.cachedStatus) {
      this.cachedStatus = {
        ...this.cachedStatus,
        isLocalDaemonOnline: false,
        activeDaemon: 'none',
        activeEndpoint: '',
        activeLayer: 'cloud',
        checkedAt: Date.now()
      };
    }
  }

  /**
   * Selects the best local model for a given execution tier ('fast' | 'reasoning')
   * based on user preference and actually installed models on the active daemon.
   */
  public selectBestLocalModel(
    installedModels: string[],
    tier: 'fast' | 'reasoning' = 'reasoning'
  ): string {
    const pinnedRaw = safeGetStorageItem('genieflow_local_model');
    const pinned = pinnedRaw ? pinnedRaw.trim() : '';

    if (pinned) {
      if (!installedModels || installedModels.length === 0) {
        return pinned;
      }
      const lowerPinned = pinned.toLowerCase();
      const exactMatch = installedModels.find(m => m.toLowerCase() === lowerPinned);
      if (exactMatch) {
        return exactMatch;
      }
      const prefixMatch = installedModels.find(
        m => m.toLowerCase().startsWith(lowerPinned) || lowerPinned.startsWith(m.toLowerCase())
      );
      if (prefixMatch) {
        return prefixMatch;
      }
    }

    if (installedModels && installedModels.length > 0) {
      const chatModels = installedModels.filter(m => !EMBEDDING_MODEL_PATTERN.test(m));
      const pool = chatModels.length > 0 ? chatModels : installedModels;

      const reasoningPriority = [
        'deepseek-r1',
        'qwq',
        'nemotron',
        'genieflow-expert',
        'sutraflow-expert',
        'qwen2.5:32b',
        'qwen2.5:14b',
        'qwen2.5:7b',
        'qwen',
        'llama3'
      ];

      const fastPriority = [
        'qwen2.5:7b',
        'llama3.2',
        'mistral',
        'gemma',
        'qwen',
        'llama3'
      ];

      const patterns = tier === 'reasoning' ? reasoningPriority : fastPriority;
      for (const pat of patterns) {
        const found = pool.find(m => m.toLowerCase().includes(pat));
        if (found) {
          return found;
        }
      }

      return pool[0];
    }

    return DEFAULT_FALLBACK_MODEL;
  }

  /**
   * Auto-detects local GPU hardware and active local LLM server endpoints.
   * Cached for 30s when healthy or 60s when offline unless `forceRefresh` is true.
   */
  public async detect(forceRefresh = false): Promise<HardwareLayerStatus> {
    const now = Date.now();
    if (!forceRefresh && this.cachedStatus) {
      const ttl = this.cachedStatus.isLocalDaemonOnline ? HEALTHY_CACHE_TTL_MS : OFFLINE_CACHE_TTL_MS;
      if (now - this.cachedStatus.checkedAt < ttl) {
        const currentMode = this.getLayerMode();
        if (this.cachedStatus.layerMode !== currentMode) {
          this.cachedStatus = {
            ...this.cachedStatus,
            layerMode: currentMode,
            activeLayer: this.resolveActiveLayer(this.cachedStatus.isLocalDaemonOnline, currentMode)
          };
        }
        return this.cachedStatus;
      }
    }

    if (!forceRefresh && this.inflightDetect) {
      return this.inflightDetect;
    }

    this.inflightDetect = this.performDetection().finally(() => {
      this.inflightDetect = null;
    });

    return this.inflightDetect;
  }

  private resolveActiveLayer(isDaemonOnline: boolean, mode: ExecutionLayerMode): SovereignLayerId {
    if (!isDaemonOnline || mode === 'cloud-first') {
      return 'cloud';
    }
    if (mode === 'local-first' || shouldPreferLocalGpu()) {
      return 'local-gpu';
    }
    return 'hybrid';
  }

  private resolveProbeUrl(probeUrl: string): string {
    if (probeUrl.startsWith('/')) {
      if (typeof window !== 'undefined' && window.location?.origin && window.location.origin.startsWith('http')) {
        return `${window.location.origin}${probeUrl}`;
      }
      return `http://localhost:3000${probeUrl}`;
    }
    return probeUrl;
  }

  private async probeEndpoint(candidate: ProbeCandidate): Promise<{ online: boolean; models: string[] }> {
    const { signal, cleanup } = createTimeoutSignal(PROBE_TIMEOUT_MS);
    try {
      const res = await fetch(this.resolveProbeUrl(candidate.probeUrl), {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal
      });

      if (!res.ok) {
        return { online: false, models: [] };
      }

      const data = await res.json().catch(() => null);
      if (!data || data.offline === true) {
        return { online: false, models: [] };
      }

      if (candidate.format === 'ollama-tags') {
        const models: string[] = Array.isArray(data.models)
          ? data.models
              .map((m: any) => (typeof m === 'string' ? m : m?.name || m?.model || ''))
              .filter((name: string) => Boolean(name))
          : [];
        return { online: true, models };
      }

      const models: string[] = Array.isArray(data.data)
        ? data.data
            .map((m: any) => (typeof m === 'string' ? m : m?.id || m?.name || ''))
            .filter((id: string) => Boolean(id))
        : Array.isArray(data.models)
          ? data.models
              .map((m: any) => (typeof m === 'string' ? m : m?.name || m?.id || ''))
              .filter((id: string) => Boolean(id))
          : [];

      return { online: true, models };
    } catch {
      return { online: false, models: [] };
    } finally {
      cleanup();
    }
  }

  private async performDetection(): Promise<HardwareLayerStatus> {
    const layerMode = this.getLayerMode();

    let hasLocalGpu = false;
    let gpuName = 'None detected';
    let vendor = 'unknown';
    let vramMb: number | undefined;
    let isLocalDaemonOnline = false;
    let activeDaemon: LocalDaemonKind = 'none';
    let activeEndpoint = '';
    let ollamaNativeBase: string | undefined;
    let installedModels: string[] = [];

    // 1. Query Electron native GPU & local daemon bridge first if running in desktop app
    try {
      const bridgeDetect = typeof window !== 'undefined'
        ? (window as any).electronBridge?.gpu?.detect
        : undefined;

      if (typeof bridgeDetect === 'function') {
        const bridgeRes = await bridgeDetect();
        if (bridgeRes && bridgeRes.success !== false) {
          if (typeof bridgeRes.hasLocalGpu === 'boolean') {
            hasLocalGpu = bridgeRes.hasLocalGpu;
          }
          if (bridgeRes.gpuName) {
            gpuName = String(bridgeRes.gpuName);
          }
          if (bridgeRes.vendor) {
            vendor = String(bridgeRes.vendor).toLowerCase();
          }
          if (typeof bridgeRes.vramMb === 'number' && bridgeRes.vramMb > 0) {
            vramMb = bridgeRes.vramMb;
          }
          if (bridgeRes.activeEndpoint) {
            isLocalDaemonOnline = true;
            activeEndpoint = normalizeOpenAiBase(String(bridgeRes.activeEndpoint));
            const daemonStr = String(bridgeRes.activeDaemon || 'ollama').toLowerCase();
            if (daemonStr === 'ollama' || daemonStr === 'vllm' || daemonStr === 'lmstudio') {
              activeDaemon = daemonStr;
            } else {
              activeDaemon = 'custom';
            }
            if (activeDaemon === 'ollama') {
              ollamaNativeBase = activeEndpoint.replace(/\/v1$/, '');
            }
          }
          if (Array.isArray(bridgeRes.installedModels) && bridgeRes.installedModels.length > 0) {
            installedModels = bridgeRes.installedModels.map((m: any) => String(m)).filter(Boolean);
          }
        }
      }
    } catch {
      // Fall through cleanly to browser renderer probing
    }

    // 2. Enrich GPU adapter name via WebGL renderer inspection if not populated by Electron
    if (!gpuName || gpuName === 'None detected') {
      if (!this.cachedBrowserGpu) {
        this.cachedBrowserGpu = detectBrowserWebGlGpu();
      }
      if (this.cachedBrowserGpu.gpuName && this.cachedBrowserGpu.gpuName !== 'None detected') {
        gpuName = this.cachedBrowserGpu.gpuName;
        vendor = this.cachedBrowserGpu.vendor;
        hasLocalGpu = hasLocalGpu || this.cachedBrowserGpu.hasGpu;
      }
    }

    // 3. Probe local HTTP inference servers directly if Electron bridge did not return an active endpoint
    if (!isLocalDaemonOnline || installedModels.length === 0) {
      const customGpuUrl = safeGetStorageItem('genieflow_local_gpu_url') || '';
      const candidates: ProbeCandidate[] = [
        ...buildCustomCandidates(customGpuUrl),
        {
          daemon: 'ollama',
          probeUrl: 'http://127.0.0.1:11434/api/tags',
          openAiBase: 'http://127.0.0.1:11434/v1',
          ollamaBase: 'http://127.0.0.1:11434',
          format: 'ollama-tags'
        },
        {
          daemon: 'vllm',
          probeUrl: 'http://127.0.0.1:8000/v1/models',
          openAiBase: 'http://127.0.0.1:8000/v1',
          format: 'openai-models'
        },
        {
          daemon: 'lmstudio',
          probeUrl: 'http://127.0.0.1:1234/v1/models',
          openAiBase: 'http://127.0.0.1:1234/v1',
          format: 'openai-models'
        }
      ];

      // Include Vite same-origin proxy when running inside browser dev/preview server
      if (typeof window !== 'undefined' && window.location?.protocol?.startsWith('http')) {
        candidates.push({
          daemon: 'vite-proxy',
          probeUrl: '/api/ollama/api/tags',
          openAiBase: '/api/ollama/v1',
          ollamaBase: '/api/ollama',
          format: 'ollama-tags'
        });
      }

      // Deduplicate probe URLs
      const seenProbeUrls = new Set<string>();
      const uniqueCandidates = candidates.filter(c => {
        if (seenProbeUrls.has(c.probeUrl)) return false;
        seenProbeUrls.add(c.probeUrl);
        return true;
      });

      for (const candidate of uniqueCandidates) {
        const probeRes = await this.probeEndpoint(candidate);
        if (probeRes.online) {
          isLocalDaemonOnline = true;
          activeDaemon = candidate.daemon;
          activeEndpoint = candidate.openAiBase;
          ollamaNativeBase = candidate.ollamaBase;
          if (probeRes.models.length > 0) {
            installedModels = probeRes.models;
          }
          break;
        }
      }
    }

    if (isLocalDaemonOnline) {
      hasLocalGpu = true;
      if (!gpuName || gpuName === 'None detected') {
        gpuName = `Local GPU (${activeDaemon.toUpperCase()})`;
      }
    }

    const recommendedReasoningModel = this.selectBestLocalModel(installedModels, 'reasoning');
    const recommendedFastModel = this.selectBestLocalModel(installedModels, 'fast');
    const activeLayer = this.resolveActiveLayer(isLocalDaemonOnline, layerMode);

    const status: HardwareLayerStatus = {
      hasLocalGpu,
      isLocalDaemonOnline,
      gpuName,
      vendor,
      vramMb,
      activeDaemon,
      activeEndpoint,
      ollamaNativeBase,
      installedModels,
      recommendedFastModel,
      recommendedReasoningModel,
      activeLayer,
      layerMode,
      checkedAt: Date.now()
    };

    this.cachedStatus = status;
    return status;
  }
}

export const hardwareLayerDetector = HardwareLayerDetector.getInstance();
