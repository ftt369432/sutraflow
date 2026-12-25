import yaml from 'js-yaml';
import { domainPackRegistry } from './DomainPackRegistry';

export interface PackDeadlineRule {
  rule_id: string;
  condition: string;
  calculator: string;
  basis: string;
  review_required: boolean;
}

export interface PackTaxonomyRule {
  tag: string;
  label: string;
  vault_folder: string;
  priority: 'low' | 'normal' | 'high' | 'critical';
  match_any?: string[];
  regex_patterns?: string[];
  extract?: string[];
  deadline_rules?: PackDeadlineRule[];
}

export interface PackTaxonomy {
  version: string;
  vertical_id: string;
  isolation_profile?: string;
  default_status?: string;
  default_priority?: string;
  fallback_tag?: string;
  global_extract?: string[];
  rules: PackTaxonomyRule[];
}

export interface PackPreFlightCheck {
  check_id: string;
  label: string;
  trigger_keywords: string[];
  required_documents: Array<{
    key: string;
    label: string;
    match_any: string[];
  }>;
  blocking_mode?: 'flag_deficit' | 'block_draft';
}

export interface PreFlightDeficitReport {
  checkId: string;
  label: string;
  blockingMode: 'flag_deficit' | 'block_draft';
  presentDocuments: string[];
  missingDocuments: string[];
}

export type HudMetricKey =
  | 'active_routines'
  | 'review_queue'
  | 'pending_tasks'
  | 'active_missions'
  | 'attached_drives'
  | 'pre_flight_gates';

export interface PackHudKpi {
  id: string;
  label: string;
  metric: HudMetricKey;
  hint: string;
  route: string;
}

export interface PackHudQuickPrompt {
  label: string;
  prompt: string;
}

export interface PackHudRecommendedRoutine {
  title: string;
  schedule: string;
  description: string;
  localOnly?: boolean;
  instructionsMarkdown: string;
}

export interface PackHudPreset {
  subtitle: string;
  accent?: 'blue' | 'indigo' | 'emerald' | 'amber';
  kpis: PackHudKpi[];
  quick_prompts: PackHudQuickPrompt[];
  recommended_routines: PackHudRecommendedRoutine[];
}

export interface VerticalManifest {
  schema_version: string;
  product: string;
  domain: string;
  vertical_pack: {
    vertical_id: string;
    display_name: string;
    tier?: string;
    pack_files?: string[];
  };
  vault_namespaces?: {
    root?: string;
    inbox_dropzone?: string;
    matters_root?: string;
    matter_subfolders?: string[];
    matter_log_filename?: string;
    precedents_authorities?: string;
  };
  human_review_gate?: {
    mandatory: boolean;
    mode?: string;
    stage_outputs_in?: string;
    block_direct_efiling?: boolean;
    block_direct_client_send?: boolean;
    block_direct_opposing_counsel_send?: boolean;
  };
  deterministic_tools?: {
    mcp_server?: string;
    disallow_llm_arithmetic?: boolean;
    route_to_mcp_for?: string[];
    fallback_when_tool_unavailable?: string;
  };
  pre_flight_checks?: PackPreFlightCheck[];
  hud_preset?: PackHudPreset;
}

export interface LoadedVerticalPack {
  verticalId: string;
  displayName: string;
  manifest: VerticalManifest;
  taxonomy: PackTaxonomy | null;
  skillMarkdown: string;
}

export interface PackClassificationResult {
  verticalId: string;
  displayName: string;
  tag: string;
  label: string;
  vaultFolder: string;
  priority: 'low' | 'normal' | 'high' | 'critical';
  extractFields: string[];
  deadlineRules: PackDeadlineRule[];
  matchedBy: string;
  reviewGateRequired: boolean;
  stageOutputsIn: string;
  mcpServer?: string;
}

export const ACTIVE_VERTICAL_PACK_KEY = 'sutraflow_active_vertical_pack';

// Auto-discover ALL drop-in vertical packs under /.agents/packs/<vertical_id>/*
const rawPackFiles = import.meta.glob('/.agents/packs/**/*.{json,yaml,yml,md}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

let cachedPacks: LoadedVerticalPack[] | null = null;

function compilePythonStyleRegex(pattern: string): RegExp | null {
  try {
    let flags = 'i';
    let body = pattern;
    const inlineFlag = body.match(/^\(\?([imsx]+)\)/);
    if (inlineFlag) {
      const f = inlineFlag[1].replace('x', '');
      flags = Array.from(new Set((flags + f).split(''))).join('');
      body = body.slice(inlineFlag[0].length);
    }
    return new RegExp(body, flags);
  } catch {
    return null;
  }
}

export function listVerticalPacks(): LoadedVerticalPack[] {
  if (cachedPacks) return cachedPacks;

  const grouped = new Map<
    string,
    { manifestRaw?: string; taxonomyRaw?: string; skillRaw?: string }
  >();

  for (const [filePath, content] of Object.entries(rawPackFiles)) {
    const match = filePath.match(/\/\.agents\/packs\/([^/]+)\/([^/]+)$/);
    if (!match) continue;
    const [, verticalId, fileName] = match;
    const bucket = grouped.get(verticalId) || {};
    const lower = fileName.toLowerCase();
    if (lower === 'vertical_manifest.json') bucket.manifestRaw = content;
    else if (lower === 'tag_taxonomy.yaml' || lower === 'tag_taxonomy.yml') bucket.taxonomyRaw = content;
    else if (lower === 'skill.md') bucket.skillRaw = content;
    grouped.set(verticalId, bucket);
  }

  const packs: LoadedVerticalPack[] = [];
  for (const [verticalId, bucket] of grouped.entries()) {
    if (!bucket.manifestRaw) continue;
    try {
      const manifest = JSON.parse(bucket.manifestRaw) as VerticalManifest;
      let taxonomy: PackTaxonomy | null = null;
      if (bucket.taxonomyRaw) {
        taxonomy = (yaml.load(bucket.taxonomyRaw) as PackTaxonomy) || null;
      }
      packs.push({
        verticalId: manifest.vertical_pack?.vertical_id || verticalId,
        displayName: manifest.vertical_pack?.display_name || verticalId,
        manifest,
        taxonomy,
        skillMarkdown: bucket.skillRaw || '',
      });
    } catch (err) {
      console.warn(`[VerticalPackEngine] Failed to load pack "${verticalId}":`, err);
    }
  }

  cachedPacks = packs;
  return packs;
}

export function setActiveVerticalPack(verticalId: string | null): void {
  if (typeof localStorage === 'undefined') return;
  if (!verticalId || verticalId === 'none' || verticalId === 'universal-core') {
    localStorage.removeItem(ACTIVE_VERTICAL_PACK_KEY);
  } else {
    localStorage.setItem(ACTIVE_VERTICAL_PACK_KEY, verticalId);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sutraflow:vertical-pack-changed', { detail: { verticalId: verticalId || 'universal-core' } }));
  }
}

export const UNIVERSAL_CORE_HUD_PRESET: PackHudPreset = {
  subtitle: 'Universal Sovereign Agent OS · Local-First GPU + Self-Building Routines',
  accent: 'blue',
  kpis: [
    { id: 'missions', label: 'Active Missions', metric: 'active_missions', hint: 'Agent HQ sessions', route: '/hq' },
    { id: 'routines', label: 'Active Routines', metric: 'active_routines', hint: 'Autonomous Heartbeat', route: '/hq' },
    { id: 'review', label: 'Review Queue', metric: 'review_queue', hint: 'Human sign-off gate', route: '/hq' },
    { id: 'drives', label: 'Attached Vaults', metric: 'attached_drives', hint: 'Local & cloud drives', route: '/drive' },
  ],
  quick_prompts: [
    { label: 'Build a New Autonomous Routine', prompt: 'Interview me briefly or build and save a new autonomous Quick Routine using create_quick_routine for my top recurring workflow.' },
    { label: 'Audit Invoices & Block Duplicate Billing', prompt: 'Build and save an autonomous routine using create_quick_routine that cross-checks my Sent emails against prior invoice PDFs in SutraDrive, runs verify_ledger_math, flags unbilled work, and blocks double-billing.' },
    { label: 'Run Memory Graph Self-Heal Check', prompt: 'Run heal_memory_graph and summarize what entities and connections are currently in my Persistent Memory Graph.' },
  ],
  recommended_routines: [],
};

export function getActiveHudPreset(explicitPack?: LoadedVerticalPack | null): {
  verticalId: string;
  displayName: string;
  preset: PackHudPreset;
  preFlightGateCount: number;
} {
  const pack = explicitPack !== undefined ? explicitPack : getActiveVerticalPack();
  if (pack?.manifest?.hud_preset) {
    return {
      verticalId: pack.verticalId,
      displayName: pack.displayName,
      preset: pack.manifest.hud_preset,
      preFlightGateCount: (pack.manifest.pre_flight_checks || []).length,
    };
  }
  return {
    verticalId: 'universal-core',
    displayName: 'Universal Core',
    preset: UNIVERSAL_CORE_HUD_PRESET,
    preFlightGateCount: 0,
  };
}

export function getActiveVerticalPack(): LoadedVerticalPack | null {
  const packs = listVerticalPacks();
  if (packs.length === 0) return null;

  // 1. Explicit vertical pack override in localStorage
  try {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(ACTIVE_VERTICAL_PACK_KEY) : null;
    if (stored) {
      const match = packs.find((p) => p.verticalId === stored);
      if (match) return match;
    }
  } catch {
    // ignore
  }

  // 2. Respect DomainPackRegistry: Universal Core stays pack-free unless explicitly matched
  const activeDomain = domainPackRegistry.getActivePackId();
  if (activeDomain === 'universal-core') return null;
  if (activeDomain === 'legal-sovereign') {
    return packs.find((p) => p.verticalId === 'ca_law_wcab_pi') || packs[0] || null;
  }

  return null;
}

/**
 * Generic, data-driven classifier: evaluates any loaded Vertical Pack's tag_taxonomy.yaml
 * against incoming text without hardcoding vertical rules in application code.
 */
export function classifyDocumentWithPack(
  text: string,
  explicitPack?: LoadedVerticalPack | null
): PackClassificationResult | null {
  const cleanText = (text || '').trim();
  if (!cleanText) return null;

  const activePack = explicitPack !== undefined ? explicitPack : getActiveVerticalPack();
  const candidates = activePack
    ? [activePack]
    : domainPackRegistry.getActivePackId() === 'auto'
      ? listVerticalPacks()
      : [];

  const lowerText = cleanText.toLowerCase();

  for (const pack of candidates) {
    const rules = pack.taxonomy?.rules || [];
    for (const rule of rules) {
      let matchedBy = '';

      if (Array.isArray(rule.regex_patterns)) {
        for (const pat of rule.regex_patterns) {
          const rx = compilePythonStyleRegex(pat);
          if (rx && rx.test(cleanText)) {
            matchedBy = `regex:${pat}`;
            break;
          }
        }
      }

      if (!matchedBy && Array.isArray(rule.match_any)) {
        for (const kw of rule.match_any) {
          if (kw && lowerText.includes(kw.toLowerCase())) {
            matchedBy = `keyword:${kw}`;
            break;
          }
        }
      }

      if (matchedBy) {
        return {
          verticalId: pack.verticalId,
          displayName: pack.displayName,
          tag: rule.tag,
          label: rule.label,
          vaultFolder: rule.vault_folder,
          priority: rule.priority || 'normal',
          extractFields: rule.extract || [],
          deadlineRules: rule.deadline_rules || [],
          matchedBy,
          reviewGateRequired: Boolean(pack.manifest.human_review_gate?.mandatory),
          stageOutputsIn: pack.manifest.human_review_gate?.stage_outputs_in || '05_DRAFTS_REVIEW_GATE',
          mcpServer: pack.manifest.deterministic_tools?.mcp_server,
        };
      }
    }
  }

  return null;
}

/**
 * Declarative Mandatory Deficit Gate: checks any active vertical pack's
 * `pre_flight_checks` against available text & filenames before drafting.
 */
export function evaluatePreFlightDeficits(
  pack: LoadedVerticalPack | null,
  contextText: string,
  availableFileNames: string[] = []
): PreFlightDeficitReport[] {
  if (!pack?.manifest?.pre_flight_checks?.length) return [];
  const normalizedFiles = availableFileNames.map((f) => `${f} ${f.replace(/_/g, ' ')}`).join(' ');
  const hay = `${contextText || ''}\n${normalizedFiles}`.toLowerCase();
  const reports: PreFlightDeficitReport[] = [];

  for (const check of pack.manifest.pre_flight_checks) {
    const triggered = (check.trigger_keywords || []).some(
      (kw) => kw && hay.includes(kw.toLowerCase())
    );
    if (!triggered) continue;

    const presentDocuments: string[] = [];
    const missingDocuments: string[] = [];

    for (const req of check.required_documents || []) {
      const found = (req.match_any || []).some(
        (kw) => kw && hay.includes(kw.toLowerCase())
      );
      if (found) presentDocuments.push(req.label);
      else missingDocuments.push(req.label);
    }

    if (missingDocuments.length > 0) {
      reports.push({
        checkId: check.check_id,
        label: check.label,
        blockingMode: check.blocking_mode || 'flag_deficit',
        presentDocuments,
        missingDocuments,
      });
    }
  }

  return reports;
}
