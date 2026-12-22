/**
 * Centralized AI Model & Tier Registry (Single Point of Entry)
 *
 * Update models here when providers upgrade, deprecate models, or when
 * swapping in a new model for benchmarks / contests.
 */

export type ModelTierId = 'auto' | 'eco' | 'fast' | 'deep' | 'contest';
export type RoutedProvider = 'local' | 'nvidia' | 'gemini' | 'groq' | 'claude' | 'antigravity';

export interface ModelTierConfig {
  id: Exclude<ModelTierId, 'auto'>;
  label: string;
  shortLabel: string;
  provider: RoutedProvider;
  model: string;
  costHint: string;
}

export const MODEL_TIERS: Record<Exclude<ModelTierId, 'auto'>, ModelTierConfig> = {
  eco: {
    id: 'eco',
    label: 'Eco — Local RTX 4090 (qwen4-fable:35b-a3b · $0)',
    shortLabel: 'Eco (Local)',
    provider: 'local',
    model: 'qwen4-fable:35b-a3b',
    costHint: '$0 local',
  },
  fast: {
    id: 'fast',
    label: 'Fast — Gemini 3.1 Flash Lite (Low Credit)',
    shortLabel: 'Fast (Flash)',
    provider: 'gemini',
    model: 'gemini-3.1-flash-lite',
    costHint: 'Low cost',
  },
  deep: {
    id: 'deep',
    label: 'Deep — NVIDIA Nemotron 550B',
    shortLabel: 'Deep (550B)',
    provider: 'nvidia',
    model: 'nvidia/nemotron-3-ultra-550b-a55b',
    costHint: 'Heavy reasoning',
  },
  contest: {
    id: 'contest',
    label: 'Contest / Custom Slot (Gemini Pro)',
    shortLabel: 'Contest',
    provider: 'gemini',
    model: 'gemini-3-pro-preview',
    costHint: 'Custom / Contest',
  },
};

export function resolveRoutineModelTarget(routine: {
  category?: string;
  title?: string;
  instructionsMarkdown?: string;
  modelTier?: ModelTierId;
}): ModelTierConfig {
  const explicit = routine.modelTier;
  if (explicit && explicit !== 'auto' && MODEL_TIERS[explicit]) {
    return MODEL_TIERS[explicit];
  }

  // Auto complexity routing: reserve heavy 550B for legal/complex reasoning;
  // route email sorting, triage, tasks, and calendar routines to Fast/Flash.
  const text = `${routine.title || ''} ${routine.instructionsMarkdown || ''}`;
  const isHeavyLegalOrAnalysis =
    routine.category === 'legal' ||
    /\b(eams|recon|petition|brief|trial|wcab|qme|pqme|penalty|deposition|audit|chess\s*strategy)\b/i.test(text);

  return isHeavyLegalOrAnalysis ? MODEL_TIERS.deep : MODEL_TIERS.fast;
}
