export interface DetectedGpuInfo {
  name: string;
  vramTotalMb: number;
  vramFreeMb: number;
  vendor: string;
}

export interface InstalledLocalModel {
  name: string;
  sizeGb: number;
}

export interface HardwareScanResult {
  success: boolean;
  platform: string;
  cpuModel: string;
  cpuCores: number;
  totalRamGb: number;
  freeRamGb: number;
  gpus: DetectedGpuInfo[];
  ollamaRunning: boolean;
  ollamaModels: InstalledLocalModel[];
  localServerUrl: string | null;
  tierLabel: 'Enthusiast (20GB+ VRAM)' | 'Prosumer (10-19GB VRAM)' | 'Standard (6-9GB VRAM)' | 'CPU / Hybrid Cloud';
}

export interface SymphonyModelRecommendation {
  role: 'Speed Router' | 'Deep Reasoner & Long Context' | 'Local RAG Embeddings';
  ollamaTag: string;
  hfSearchQuery: string;
  contextLength: string;
  whyRecommended: string;
}

export interface HuggingFaceModelHit {
  id: string;
  downloads: number;
  likes: number;
  pipelineTag: string;
  url: string;
}

export async function scanLocalHardware(): Promise<HardwareScanResult> {
  const bridge = (window as any)?.electronBridge;
  if (bridge?.hardware?.detect) {
    try {
      const res = await bridge.hardware.detect();
      if (res?.success) {
        return {
          ...res,
          tierLabel: classifyHardwareTier(res.gpus || [], res.totalRamGb || 0),
        };
      }
    } catch {}
  }

  // Browser fallback: probe local Ollama directly
  let ollamaRunning = false;
  let ollamaModels: InstalledLocalModel[] = [];
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 1500);
    const res = await fetch('http://127.0.0.1:11434/api/tags', { signal: controller.signal });
    clearTimeout(t);
    if (res.ok) {
      ollamaRunning = true;
      const json = await res.json();
      ollamaModels = (json?.models || []).map((m: any) => ({
        name: m.name,
        sizeGb: m.size ? Math.round((m.size / (1024 ** 3)) * 10) / 10 : 0,
      }));
    }
  } catch {}

  const totalRamGb = (navigator as any)?.deviceMemory || 16;
  return {
    success: true,
    platform: navigator.platform || 'web',
    cpuModel: 'Browser Runtime',
    cpuCores: navigator.hardwareConcurrency || 4,
    totalRamGb,
    freeRamGb: totalRamGb,
    gpus: [],
    ollamaRunning,
    ollamaModels,
    localServerUrl: null,
    tierLabel: classifyHardwareTier([], totalRamGb),
  };
}

function classifyHardwareTier(
  gpus: DetectedGpuInfo[],
  totalRamGb: number
): HardwareScanResult['tierLabel'] {
  const maxVramGb = gpus.reduce((max, g) => Math.max(max, (g.vramTotalMb || 0) / 1024), 0);
  if (maxVramGb >= 20) return 'Enthusiast (20GB+ VRAM)';
  if (maxVramGb >= 10) return 'Prosumer (10-19GB VRAM)';
  if (maxVramGb >= 5.5) return 'Standard (6-9GB VRAM)';
  if (totalRamGb >= 32) return 'Standard (6-9GB VRAM)';
  return 'CPU / Hybrid Cloud';
}

export function recommendSymphonyModels(
  scan: HardwareScanResult,
  trackId: string
): SymphonyModelRecommendation[] {
  const maxVramGb = scan.gpus.reduce((max, g) => Math.max(max, (g.vramTotalMb || 0) / 1024), 0);
  const isCoding = trackId === 'coding';

  if (maxVramGb >= 20) {
    return [
      {
        role: 'Speed Router',
        ollamaTag: 'qwen2.5:7b',
        hfSearchQuery: 'Qwen2.5-7B-Instruct GGUF',
        contextLength: '32k tokens',
        whyRecommended: 'Sub-second responses for chat, file triage, and routing on 20GB+ VRAM.',
      },
      {
        role: 'Deep Reasoner & Long Context',
        ollamaTag: isCoding ? 'qwen2.5-coder:32b' : 'qwen2.5:32b',
        hfSearchQuery: isCoding ? 'Qwen2.5-Coder-32B-Instruct GGUF' : 'Qwen2.5-32B-Instruct GGUF',
        contextLength: '32k–128k tokens',
        whyRecommended: 'Fits cleanly in 24GB VRAM (Q4) for heavy multi-doc synthesis and full-stack coding.',
      },
      {
        role: 'Local RAG Embeddings',
        ollamaTag: 'nomic-embed-text',
        hfSearchQuery: 'nomic-embed-text-v1.5 GGUF',
        contextLength: '8k chunk window',
        whyRecommended: 'Zero-latency local vector indexing for your private Memory Vault.',
      },
    ];
  }

  if (maxVramGb >= 10) {
    return [
      {
        role: 'Speed Router',
        ollamaTag: 'llama3.2:3b',
        hfSearchQuery: 'Llama-3.2-3B-Instruct GGUF',
        contextLength: '32k tokens',
        whyRecommended: 'Instant lightweight routing while leaving headroom in 12–16GB VRAM.',
      },
      {
        role: 'Deep Reasoner & Long Context',
        ollamaTag: isCoding ? 'qwen2.5-coder:14b' : 'qwen2.5:14b',
        hfSearchQuery: isCoding ? 'Qwen2.5-Coder-14B-Instruct GGUF' : 'Qwen2.5-14B-Instruct GGUF',
        contextLength: '32k–64k tokens',
        whyRecommended: 'Best balance of intelligence, speed, and context length for 12–16GB VRAM.',
      },
      {
        role: 'Local RAG Embeddings',
        ollamaTag: 'nomic-embed-text',
        hfSearchQuery: 'nomic-embed-text-v1.5 GGUF',
        contextLength: '8k chunk window',
        whyRecommended: 'Fast local embeddings for document cross-referencing.',
      },
    ];
  }

  if (maxVramGb >= 5.5 || scan.totalRamGb >= 24) {
    return [
      {
        role: 'Speed Router',
        ollamaTag: 'qwen2.5:3b',
        hfSearchQuery: 'Qwen2.5-3B-Instruct GGUF',
        contextLength: '16k tokens',
        whyRecommended: 'Ultra-fast local responses on 6–8GB GPUs or 24GB+ RAM.',
      },
      {
        role: 'Deep Reasoner & Long Context',
        ollamaTag: isCoding ? 'qwen2.5-coder:7b' : 'qwen2.5:7b',
        hfSearchQuery: isCoding ? 'Qwen2.5-Coder-7B-Instruct GGUF' : 'Qwen2.5-7B-Instruct GGUF',
        contextLength: '32k tokens',
        whyRecommended: 'Fits comfortably in 6–8GB VRAM with strong reasoning and tool accuracy.',
      },
      {
        role: 'Local RAG Embeddings',
        ollamaTag: 'all-minilm',
        hfSearchQuery: 'all-MiniLM-L6-v2 GGUF',
        contextLength: '2k chunk window',
        whyRecommended: 'Tiny memory footprint for private local RAG search.',
      },
    ];
  }

  return [
    {
      role: 'Speed Router',
      ollamaTag: 'llama3.2:3b',
      hfSearchQuery: 'Llama-3.2-3B-Instruct GGUF',
      contextLength: '16k tokens',
      whyRecommended: 'Runs smoothly on CPU/integrated graphics; pair with cloud models for heavy synthesis.',
    },
    {
      role: 'Deep Reasoner & Long Context',
      ollamaTag: 'qwen2.5:7b',
      hfSearchQuery: 'Qwen2.5-7B-Instruct GGUF',
      contextLength: '32k tokens',
      whyRecommended: 'Use when offline privacy is required, or route heavy tasks to Groq / Gemini / Nebius.',
    },
    {
      role: 'Local RAG Embeddings',
      ollamaTag: 'all-minilm',
      hfSearchQuery: 'all-MiniLM-L6-v2 GGUF',
      contextLength: '2k chunk window',
      whyRecommended: 'Lightweight local vector indexing for your Memory Vault.',
    },
  ];
}

export async function searchHuggingFaceModels(query: string): Promise<HuggingFaceModelHit[]> {
  const bridge = (window as any)?.electronBridge;
  if (bridge?.hardware?.searchHf) {
    try {
      const res = await bridge.hardware.searchHf({ query, limit: 6 });
      if (res?.success) return res.models || [];
    } catch {}
  }

  try {
    const res = await fetch(
      `https://huggingface.co/api/models?search=${encodeURIComponent(query)}&sort=downloads&direction=-1&limit=6`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data || []).map((m: any) => ({
      id: m.id,
      downloads: m.downloads || 0,
      likes: m.likes || 0,
      pipelineTag: m.pipeline_tag || 'text-generation',
      url: `https://huggingface.co/${m.id}`,
    }));
  } catch {
    return [];
  }
}

export async function pullLocalOllamaModel(model: string): Promise<{ success: boolean; error?: string }> {
  const bridge = (window as any)?.electronBridge;
  if (bridge?.hardware?.pullOllama) {
    return await bridge.hardware.pullOllama({ model });
  }
  return { success: false, error: 'Direct Ollama pull requires Electron desktop mode. Run `ollama pull ' + model + '` in Terminal.' };
}

export function buildLocalSymphonyMarkdown(
  scan: HardwareScanResult,
  recs: SymphonyModelRecommendation[],
  purpose: string
): string {
  const gpuLines = scan.gpus.length
    ? scan.gpus.map((g) => `- **${g.name}** (${Math.round(g.vramTotalMb / 1024 * 10) / 10} GB VRAM)`).join('\n')
    : '- No dedicated NVIDIA/AMD GPU detected (CPU / Hybrid Cloud routing active)';

  const recLines = recs
    .map(
      (r) =>
        `### ${r.role}\n- **Ollama Model:** \`${r.ollamaTag}\`\n- **Context Window:** ${r.contextLength}\n- **Hugging Face Query:** \`${r.hfSearchQuery}\`\n- **Why:** ${r.whyRecommended}`
    )
    .join('\n\n');

  return `# 🎼 LOCAL AI SYMPHONY & HARDWARE PROFILE

- **Detected Tier:** ${scan.tierLabel}
- **System RAM:** ${scan.totalRamGb} GB
- **CPU:** ${scan.cpuModel} (${scan.cpuCores} cores)
- **Ollama Daemon:** ${scan.ollamaRunning ? `Running (${scan.ollamaModels.length} local models installed)` : 'Not detected on :11434'}
- **Primary User Purpose:** ${purpose}

## 🖥️ Detected GPUs
${gpuLines}

## 🤖 Recommended Symphony of AI Models
${recLines}

## 🧠 Proactive Agent Behavior Rules
1. Always interview the user on their **purpose** (Speed vs. Deep Context vs. Zero-PHI Privacy) before selecting a model.
2. Route quick triage and formatting to the **Speed Router** model.
3. Route multi-document cross-referencing, coding, and legal/medical analysis to the **Deep Reasoner** model.
4. Keep private files indexed locally via the **Local RAG Embeddings** model in AI Drive.
5. End every completed deliverable with **2–3 Suggestive Next Actions** and offer **1-Click Save to Memory Vault**.
`;
}

