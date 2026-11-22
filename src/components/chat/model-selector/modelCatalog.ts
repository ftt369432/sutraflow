export interface LocalModel {
  name: string;
  size?: number;
}

export interface FeaturedModelOption {
  id: string;
  label: string;
  note: string;
  badge?: string;
  accent?: string;
}

export const NVIDIA_FEATURED_MODELS: FeaturedModelOption[] = [
  { id: 'nvidia/nemotron-3.5-lightning-30b-a3b', label: 'Nemotron 3.5 Lightning 30B', note: 'Fast reasoning (Sovereign Default)' },
  { id: 'nvidia/nemotron-3-ultra-550b-a55b', label: 'Nemotron 3 Ultra 550B', note: 'Deepest reasoning, 550B parameters' },
  { id: 'nvidia/nemotron-3.5-super-vl-120b-a12b', label: 'Nemotron 3.5 Super VL 120B', note: '120B multimodal & legal drafting' },
  { id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning', label: 'Nemotron 3 Nano Omni 30B', note: '30B fast reasoning & triage' },
  { id: 'nvidia/nemotron-3.5-bolt-e4b', label: 'Nemotron 3.5 Bolt E4B', note: 'Sub-400ms ultra-fast utility engine' },
];

export const GEMINI_MODELS: FeaturedModelOption[] = [
  { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash', note: 'Verified fast agentic tool-calling & streaming (~1.5s)', badge: 'Default' },
  { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash Lite', note: 'Sub-second high-volume tool execution (~0.8s)', badge: 'Fast' },
  { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro Preview', note: 'Deepest complex reasoning (auto-failover to Flash)', badge: 'Flagship' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', note: 'Stable long-context reasoning & synthesis', badge: 'Pro' },
];

export const CLAUDE_MODELS: FeaturedModelOption[] = [
  { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4', note: 'Frontier coding, tool-use & 90% prompt caching', badge: 'Default' },
  { id: 'claude-opus-4-20250514', label: 'Claude Opus 4', note: 'Maximum reasoning depth & complex architecture', badge: 'Flagship' },
  { id: 'claude-3-7-sonnet-20250219', label: 'Claude 3.7 Sonnet', note: 'Hybrid extended thinking & surgical drafting', badge: 'Thinking' },
  { id: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku', note: 'Ultra-fast, low-cost subagent execution', badge: 'Fast' },
];

export const SOVEREIGN_LOCAL_MODELS: FeaturedModelOption[] = [
  { id: 'qwen3.8:27b', label: 'Qwen 3.8 27B', badge: '52 GB Samsung SSD', note: 'Heavy Pleadings & Briefs • NVMe Partition', accent: 'text-amber-500' },
  { id: 'qwen2.5:7b', label: 'Qwen 2.5 7B', badge: '140 tok/s', note: 'Ultra-Fast Local • Instant Legal QA', accent: 'text-emerald-500' },
  { id: 'deepseek-r1:14b', label: 'DeepSeek R1 14B', badge: '60 tok/s', note: 'Fast CoT Reasoning • 9 GB VRAM', accent: 'text-purple-500' },
  { id: 'deepseek-r1:32b', label: 'DeepSeek R1 32B', badge: '19 GB RTX 4090', note: 'Deep Reasoning Engine • Local GPU', accent: 'text-indigo-500' },
  { id: 'qwen:latest', label: 'Qwen Latest', badge: '2.3 GB VRAM', note: 'Compact Local Model • Fast Execution', accent: 'text-cyan-500' },
  { id: 'llama3.2:3b', label: 'Llama 3.2 3B', badge: '2.0 GB Edge', note: 'Lightweight Edge • Zero-Latency Assistant', accent: 'text-teal-500' },
];

export const AMD_CURATED_MODELS: FeaturedModelOption[] = [
  { id: 'amd/deepseek-r1-rocm', label: 'AMD ROCm DeepSeek R1', note: 'MI300X / TensorLake inference endpoint', badge: 'AMD Key' },
  { id: 'amd/llama-3.3-70b-rocm', label: 'AMD ROCm Llama 3.3 70B', note: 'High-throughput legal drafting', badge: 'AMD Key' },
];

export function hasEnvOrStoredKey(envVal: string | undefined, storageKeys: string[]): boolean {
  if (envVal && envVal.trim().length > 0) return true;
  if (typeof window === 'undefined') return false;
  return storageKeys.some((k) => {
    try {
      return !!(localStorage.getItem(k) || '').trim();
    } catch {
      return false;
    }
  });
}

