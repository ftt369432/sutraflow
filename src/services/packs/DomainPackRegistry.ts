/**
 * SutraFlow Universal Pluggable Domain Pack Registry
 * ============================================================================
 * Decouples SutraFlow's core ReAct studio from any single vertical while
 * keeping Sovereign Legal, Healthcare Clinical, Business Agentification, and
 * Universal Core 100% first-class when selected or dynamically matched.
 * ============================================================================
 */

export type DomainPackId =
  | 'auto'
  | 'universal-core'
  | 'business-agentification'
  | 'legal-sovereign'
  | 'healthcare-clinical';

export interface DomainPackStarterPrompt {
  title: string;
  prompt: string;
}

export interface DomainPackManifest {
  id: DomainPackId;
  name: string;
  tagline: string;
  description: string;
  iconName: string;
  mcpPacks: string[];
  toolNames: string[] | 'all';
  skillKeywords: string[];
  systemDirective: string;
  starterPrompts: Array<{ title: string; prompt: string }>;
  requiresZeroPhi: boolean;
}

export const DOMAIN_PACK_STORAGE_KEY = 'sutraflow_domain_pack';
export const DOMAIN_PACK_CHANGED_EVENT = 'sutraflow:domain-pack-changed';

export const UNIVERSAL_CORE_TOOLS: string[] = [
  'view_file',
  'write_to_file',
  'write_file',
  'replace_file_content',
  'multi_replace_file_content',
  'list_dir',
  'grep_search',
  'run_command',
  'manage_task',
  'search_web',
  'read_url_content',
  'extract_web_page',
  'read_graph',
  'create_entities',
  'create_relations',
  'add_observations',
  'search_nodes',
  'spawn_subagent',
  'spawn_parallel_subagents',
  'list_subagents',
  'generate_image',
  'analyze_image',
  'analyze_video',
  'generate_video',
];

const BUILT_IN_PACKS: Record<Exclude<DomainPackId, 'auto'>, DomainPackManifest> = {
  'universal-core': {
    id: 'universal-core',
    name: 'Universal Core',
    tagline: 'General Engineering, Research, Synthesis & Autonomous Execution',
    description:
      'Clean general-purpose autonomous studio for full-stack software engineering, deep research, document synthesis, shell automation, and persistent knowledge graph orchestration.',
    iconName: 'Sparkles',
    mcpPacks: ['filesystem', 'shell', 'web-research', 'memory'],
    toolNames: [...UNIVERSAL_CORE_TOOLS],
    skillKeywords: [
      'code',
      'engineering',
      'research',
      'architecture',
      'automation',
      'script',
      'document',
      'analysis',
    ],
    systemDirective: [
      'ACTIVE DOMAIN PACK: Universal Core (General Engineering, Research & Synthesis).',
      'Operate as a principal systems architect, researcher, and autonomous operator.',
      'Do NOT inject legal pleading formatting, 28-line caption paper, or statutory jargon unless explicitly requested by the user.',
      'Ground claims empirically using filesystem reads, terminal verification, web extraction, and persistent knowledge graph state.',
    ].join('\n'),
    starterPrompts: [
      {
        title: 'Repository Architecture Audit',
        prompt:
          'Scan the active workspace, map its module boundaries and runtime dependencies, and produce an executive architecture brief with high-leverage improvements.',
      },
      {
        title: 'Deep Multi-Source Research Brief',
        prompt:
          'Research this topic across authoritative primary sources, extract clean evidence, and compile an executive decision memo with citations.',
      },
      {
        title: 'Automate Data & File Pipeline',
        prompt:
          'Inspect my target folder, build a deterministic Python automation script to process and validate the files, run it, and summarize the verified output.',
      },
    ],
    requiresZeroPhi: false,
  },

  'business-agentification': {
    id: 'business-agentification',
    name: 'AI Business Agentification Suite',
    tagline: 'Audit Companies for ROI, Convert SOPs to Agents & Automate Operations',
    description:
      'End-to-end agency and enterprise transformation suite for auditing manual bottlenecks, converting messy SOPs into deterministic AI employees & MCP pipelines, triaging CRM/lead intake, and generating executive SOWs.',
    iconName: 'Briefcase',
    mcpPacks: ['filesystem', 'shell', 'web-research', 'memory', 'business-ops'],
    toolNames: [...UNIVERSAL_CORE_TOOLS],
    skillKeywords: [
      'business-process-audit',
      'sop-to-agent-builder',
      'client-ops-automation',
      'agentify',
      'sop',
      'bottleneck',
      'crm',
      'onboarding',
      'roi',
      'lead',
      'workflow audit',
      'proposal',
      'sow',
      'operations',
    ],
    systemDirective: [
      'ACTIVE DOMAIN PACK: AI Business Agentification Suite.',
      'Operate as a Principal AI Transformation Architect & Operations Strategist.',
      'Focus on quantifiable ROI (hours saved/week, error reduction, cycle-time compression, payback period), deterministic SOP decomposition, local-GPU vs cloud privacy tiering, and human-in-the-loop approval gates.',
      'Leverage installed skills (`business-process-audit`, `sop-to-agent-builder`, `client-ops-automation`) and persist client entities, bottlenecks, and KPI baselines into the memory graph.',
    ].join('\n'),
    starterPrompts: [
      {
        title: '90-Day Business Agentification Audit',
        prompt:
          'Audit a client business across intake, operations, fulfillment, billing, and support. Score manual bottlenecks by weekly hours & error risk, assign Local GPU vs Cloud privacy tiers, and generate a 90-Day AI Agentification ROI Roadmap.',
      },
      {
        title: 'Convert Raw SOP into AI Employee',
        prompt:
          'Convert our raw team SOP / Loom transcript into a deterministic SutraFlow AI Employee spec complete with trigger contract, MCP tool schemas, verification checks, and human approval gates.',
      },
      {
        title: 'Draft Executive Proposal & SOW',
        prompt:
          'Generate an executive Statement of Work (SOW) and phased implementation proposal for deploying autonomous lead triage, client onboarding, and weekly KPI reporting agents.',
      },
    ],
    requiresZeroPhi: false,
  },

  'legal-sovereign': {
    id: 'legal-sovereign',
    name: "Sovereign Legal & CA Workers' Comp Suite",
    tagline: 'Zero-PHI Litigation Cortex, Statutory Crosswalk & 28-Line Pleading Compiler',
    description:
      'First-class California litigation and Workers\' Compensation practice controller with Labor Code & 8 CCR concordance, En Banc & CourtListener verification, PQME/CCP deadline calculators, and .docx pleading compilation.',
    iconName: 'Scale',
    mcpPacks: [
      'filesystem',
      'shell',
      'web-research',
      'memory',
      'sutra-legal',
      'sutra-medical',
      'sutra-finance',
    ],
    toolNames: 'all',
    skillKeywords: [
      'wcab',
      'pleading',
      'petition',
      'qme',
      'pqme',
      'labor code',
      '8 ccr',
      'deposition',
      'lien',
      'litigation',
      'counsel',
      'court',
      'applicant',
      'defendant',
      'plaintiff',
    ],
    systemDirective: [
      "ACTIVE DOMAIN PACK: Sovereign Legal & CA Workers' Comp Suite (Zero-PHI Enforced).",
      'Operate as Senior California Litigation & Workers\' Compensation Strategy Counsel.',
      'Ground every statutory, regulatory, and case-law assertion using `lookup_california_labor_code`, `crosswalk_8ccr_rule`, `lookup_med_legal_case`, `search_courtlistener`, and `verify_pleading_citations`.',
      'Enforce strict anti-hallucination citation verification and Zero-PHI cryptographic hygiene before any external cloud inference.',
    ].join('\n'),
    starterPrompts: [
      {
        title: 'Draft 28-Line WCAB Petition',
        prompt:
          'Draft a formal California WCAB Petition with verified Labor Code and 8 CCR citations, run the anti-sanction citation verifier, and stage it for .docx pleading compilation.',
      },
      {
        title: 'Audit Case Strategy & Deadlines',
        prompt:
          'Analyze our case timeline for 8 CCR § 10786 / LC § 5502(d)(3) procedural traps and compute exact statutory CCP / PQME deadlines.',
      },
      {
        title: 'Deposition & Medical-Legal Crosswalk',
        prompt:
          'Cross-examine deposition testimony against the medical-legal record to isolate AOE/COE contradictions and Escobedo apportionment defects.',
      },
    ],
    requiresZeroPhi: true,
  },

  'healthcare-clinical': {
    id: 'healthcare-clinical',
    name: 'Healthcare & Clinical Chronology Suite',
    tagline: 'HIPAA / Zero-PHI Clinical Chronology, ICD-10/CPT Audit & Local GPU Sovereignty',
    description:
      'Zero-PHI clinical record synthesis, longitudinal medical chronology extraction, ICD-10/CPT & OMFS coding verification, and local-GPU sovereign inference for protected health workflows.',
    iconName: 'Stethoscope',
    mcpPacks: ['filesystem', 'shell', 'memory', 'sutra-medical'],
    toolNames: [
      ...UNIVERSAL_CORE_TOOLS,
      'query_med_legal_cortex',
      'depo_phone_transcript_analyze',
      'calculate_omfs_med_legal',
      'lookup_icd10_code',
    ],
    skillKeywords: [
      'hipaa',
      'patient chart',
      'soap note',
      'icd-10',
      'cpt',
      'clinical',
      'chronology',
      'treatment record',
      'omfs',
    ],
    systemDirective: [
      'ACTIVE DOMAIN PACK: Healthcare & Clinical Chronology Suite (HIPAA / Zero-PHI Sovereign Mode).',
      'Prioritize Local GPU inference and strict PHI sanitization whenever processing patient charts, SOAP notes, diagnostic imaging summaries, or billing codes.',
      'Structure clinical chronologies chronologically with exact dates of service, provider credentials, objective findings, ICD-10/CPT codes, and cited source pages.',
    ].join('\n'),
    starterPrompts: [
      {
        title: 'Longitudinal Clinical Chronology',
        prompt:
          'Synthesize raw clinical progress notes and diagnostic reports into a date-indexed clinical chronology with objective findings, diagnoses, and provider attributions.',
      },
      {
        title: 'ICD-10 / CPT & OMFS Coding Audit',
        prompt:
          'Audit clinical encounter documentation against billed ICD-10 and CPT/OMFS codes to flag upcoding, unbundling, or missing medical necessity support.',
      },
      {
        title: 'SOAP Note & Discharge Synthesis',
        prompt:
          'Extract structured SOAP note summaries, medication reconciliations, and follow-up care directives under strict Zero-PHI local governance.',
      },
    ],
    requiresZeroPhi: true,
  },
};

const LEGAL_PATTERNS: RegExp[] = [
  /\bwcab\b/i,
  /\bpleadings?\b/i,
  /\bpetitions?\b/i,
  /\bp?qme\b/i,
  /\blabor\s+code\b/i,
  /\b8\s*ccr\b/i,
  /\bdepositions?\b/i,
  /\bliens?\b/i,
  /\blitigation\b/i,
  /\bcounsel\b/i,
  /\bcourt\b/i,
  /\bplaintiffs?\b/i,
  /\bapplicants?\b/i,
  /\bdefendants?\b/i,
];

const CLINICAL_PATTERNS: RegExp[] = [
  /\bhipaa\b/i,
  /\bpatient\s+charts?\b/i,
  /\bsoap\s+notes?\b/i,
  /\bicd-?10\b/i,
  /\bclinical\b/i,
];

const BUSINESS_PATTERNS: RegExp[] = [
  /\bagentif(?:y|ied|ication)\b/i,
  /\bsops?\b/i,
  /\bbottlenecks?\b/i,
  /\bcrm\b/i,
  /\bonboarding\b/i,
  /\broi\b/i,
  /\bleads?\b/i,
  /\bclient\s+business\b/i,
  /\bworkflow\s+audits?\b/i,
  /\bproposals?\b/i,
  /\boperations\b/i,
];

const VALID_PACK_IDS: DomainPackId[] = [
  'auto',
  'universal-core',
  'business-agentification',
  'legal-sovereign',
  'healthcare-clinical',
];

export class DomainPackRegistry {
  private static instance: DomainPackRegistry;
  private customPacks: Map<string, DomainPackManifest> = new Map();

  static getInstance(): DomainPackRegistry {
    if (!DomainPackRegistry.instance) {
      DomainPackRegistry.instance = new DomainPackRegistry();
    }
    return DomainPackRegistry.instance;
  }

  registerPack(manifest: DomainPackManifest): void {
    this.customPacks.set(manifest.id, manifest);
  }

  listPacks(): DomainPackManifest[] {
    const base = Object.values(BUILT_IN_PACKS);
    const extras = Array.from(this.customPacks.values()).filter(
      (p) => !(p.id in BUILT_IN_PACKS)
    );
    return [...base, ...extras];
  }

  getPack(packId: DomainPackId | string): DomainPackManifest | undefined {
    if (packId === 'auto') {
      return BUILT_IN_PACKS['universal-core'];
    }
    if (this.customPacks.has(packId)) {
      return this.customPacks.get(packId);
    }
    return BUILT_IN_PACKS[packId as Exclude<DomainPackId, 'auto'>];
  }

  getActivePackId(): DomainPackId {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return 'auto';
    }
    try {
      const stored = localStorage.getItem(DOMAIN_PACK_STORAGE_KEY) as DomainPackId | null;
      if (stored && (VALID_PACK_IDS.includes(stored) || this.customPacks.has(stored))) {
        return stored;
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }
    return 'auto';
  }

  setActivePackId(packId: DomainPackId): void {
    const normalized: DomainPackId =
      VALID_PACK_IDS.includes(packId) || this.customPacks.has(packId) ? packId : 'auto';

    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(DOMAIN_PACK_STORAGE_KEY, normalized);
      } catch {
        // Ignore storage write errors
      }
      window.dispatchEvent(
        new CustomEvent(DOMAIN_PACK_CHANGED_EVENT, {
          detail: { packId: normalized },
        })
      );
    }
  }

  classifyObjective(objective?: string): Exclude<DomainPackId, 'auto'> {
    const text = (objective || '').trim();
    if (!text) {
      return 'universal-core';
    }

    if (LEGAL_PATTERNS.some((rx) => rx.test(text))) {
      return 'legal-sovereign';
    }
    if (CLINICAL_PATTERNS.some((rx) => rx.test(text))) {
      return 'healthcare-clinical';
    }
    if (BUSINESS_PATTERNS.some((rx) => rx.test(text))) {
      return 'business-agentification';
    }

    for (const custom of this.customPacks.values()) {
      const lower = text.toLowerCase();
      if (custom.skillKeywords.some((kw) => lower.includes(kw.toLowerCase()))) {
        return custom.id as Exclude<DomainPackId, 'auto'>;
      }
    }

    return 'universal-core';
  }

  resolveEffectivePack(objective?: string, overridePackId?: DomainPackId | string): DomainPackManifest {
    const candidateId = (overridePackId || this.getActivePackId()) as DomainPackId | string;
    if (candidateId && candidateId !== 'auto') {
      const direct = this.getPack(candidateId);
      if (direct) {
        return direct;
      }
    }
    const inferredId = this.classifyObjective(objective);
    return this.getPack(inferredId) || BUILT_IN_PACKS['universal-core'];
  }

  static getActivePackId(): DomainPackId {
    return DomainPackRegistry.getInstance().getActivePackId();
  }

  static setActivePackId(packId: DomainPackId): void {
    DomainPackRegistry.getInstance().setActivePackId(packId);
  }

  static getPack(packId: DomainPackId | string): DomainPackManifest | undefined {
    return DomainPackRegistry.getInstance().getPack(packId);
  }

  static listPacks(): DomainPackManifest[] {
    return DomainPackRegistry.getInstance().listPacks();
  }

  static registerPack(manifest: DomainPackManifest): void {
    DomainPackRegistry.getInstance().registerPack(manifest);
  }

  static resolveEffectivePack(
    objective?: string,
    overridePackId?: DomainPackId | string
  ): DomainPackManifest {
    return DomainPackRegistry.getInstance().resolveEffectivePack(objective, overridePackId);
  }
}

export const domainPackRegistry = DomainPackRegistry.getInstance();

export function getActiveDomainPackId(): DomainPackId {
  return domainPackRegistry.getActivePackId();
}

export function setActiveDomainPackId(packId: DomainPackId): void {
  domainPackRegistry.setActivePackId(packId);
}

export function listDomainPacks(): DomainPackManifest[] {
  return domainPackRegistry.listPacks();
}

export function resolveEffectivePack(
  objective?: string,
  overridePackId?: DomainPackId | string
): DomainPackManifest {
  return domainPackRegistry.resolveEffectivePack(objective, overridePackId);
}

export default DomainPackRegistry;
