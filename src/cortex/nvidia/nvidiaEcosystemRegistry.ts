/**
 * ============================================================================
 * 🌐 NVIDIA BUILD ECOSYSTEM REGISTRY (SUTRAFLOW AI CORTEX)
 * ============================================================================
 * Reference: https://build.nvidia.com
 * Source Ecosystem:
 *   - NemoClaw: Safe agent execution, access control & data protection (OpenShell)
 *   - Agentic Skills: 330+ pre-built capabilities (AI/ML, Accelerated Computing, Physical AI)
 *   - NIM Agent Blueprints: Production multi-agent workflow reference architectures
 *   - NIM Inference Endpoints: Nemotron 3.5, Nemotron-3-Ultra-550b, DeepSeek-v4.1
 *   - Playbooks: Bare-metal, local RTX 4090, and DGX deployment guides
 * ============================================================================
 */

export interface NvidiaSkill {
    id: string;
    name: string;
    category: 'ai-ml' | 'accelerated-computing' | 'physical-ai' | 'developer-tools';
    subcategory: string;
    description: string;
    capabilities: string[];
    docsUrl: string;
    integrationMethod: 'local-mcp' | 'python-subshell' | 'nim-api' | 'instruction-skill';
    sutraflowRelevance: string;
    tags: string[];
    sampleConfig?: Record<string, any>;
}

export interface NemoClawConfig {
    version: string;
    governance: string;
    runtime: 'OpenShell' | 'Docker-Sandbox' | 'Host-Subprocess';
    safeAgentExecution: boolean;
    readOnlyPaths: string[];
    writeAllowedPaths: string[];
    restrictedPaths: string[];
    allowedNetworkHosts: string[];
    phiMasking: 'strict' | 'relaxed' | 'off';
    guardrails: string[];
}

export interface NvidiaAgentBlueprint {
    id: string;
    title: string;
    category: 'document-intelligence' | 'enterprise-rag' | 'research' | 'security' | 'voice-digital-human';
    purpose: string;
    keyComponents: string[];
    nimDependencies: string[];
    sutraflowUseCases: string[];
    docsUrl: string;
    blueprintRepo?: string;
}

export interface NvidiaNimModel {
    id: string;
    name: string;
    provider: 'nvidia' | 'deepseek' | 'meta';
    contextWindow: number;
    modalities: ('text' | 'vision' | 'audio' | 'code')[];
    endpointUrl: string;
    recommendedTask: string;
    activeInSutraflow: boolean;
}

export interface NvidiaPlaybook {
    id: string;
    title: string;
    targetHardware: string;
    summary: string;
    docsUrl: string;
}

// ----------------------------------------------------------------------------
// 1. NEMOCLAW DECLARATIVE SECURITY ARCHITECTURE
// ----------------------------------------------------------------------------
export const NEMOCLAW_SOVEREIGN_CONFIG: NemoClawConfig = {
    version: '1.2.0-sovereign',
    governance: 'NVIDIA NemoClaw OpenShell Sovereign Runtime Guard',
    runtime: 'OpenShell',
    safeAgentExecution: true,
    readOnlyPaths: [
        '\\\\desktop-mvs9k1i\\E\\Server\\SECRETARY LEGAL\\WORKERS\' COMPENSATION CASES\\',
        'H:\\My Drive\\00 ALLEN\\',
        'G:\\My Drive\\00 ALLEN\\',
        'I:\\.genieflowai.brain\\CLIENTS\\',
        'E:\\.genieflowai.brain\\CLIENTS\\'
    ],
    writeAllowedPaths: [
        '02_OUTPUT/**',
        'CLIENTS/**/drafts/**',
        'infrastructure/4090_training/**',
        'scratch/**'
    ],
    restrictedPaths: [
        '*.pem',
        '*.key',
        '.env',
        '**/.git/**',
        'C:\\Windows\\**'
    ],
    allowedNetworkHosts: [
        'integrate.api.nvidia.com',
        'api.studio.nebius.ai',
        'api.groq.com',
        'generativelanguage.googleapis.com',
        'localhost:11434',
        'localhost:8000'
    ],
    phiMasking: 'strict',
    guardrails: [
        'Zero-Server-Modification Shield',
        'Direct PHI Tokenizer (SSN, DOB, Phone)',
        'Verbatim Legal Citation Verification',
        'Anti-Sanction Statutory Audit (LC § 5813 & CCP § 128.7)'
    ]
};

// ----------------------------------------------------------------------------
// 2. HIGH-IMPACT NVIDIA AGENTIC SKILLS CATALOG
// ----------------------------------------------------------------------------
export const NVIDIA_AGENTIC_SKILLS: NvidiaSkill[] = [
    // --- AI and Machine Learning (216+ catalog) ---
    {
        id: 'nvidia-rag-blueprint',
        name: 'NVIDIA Enterprise RAG Skill',
        category: 'ai-ml',
        subcategory: 'Retrieval Augmented Generation',
        description: 'Deploys, configures, and tunes hybrid dense/sparse retrieval with NeMo Retriever and reciprocal rank fusion.',
        capabilities: ['NeMo Retriever Embedding', 'Hybrid Reranking', 'Vector Store Indexing', 'Chunking Strategy'],
        docsUrl: 'https://build.nvidia.com/skills/nvidia-rag-blueprint',
        integrationMethod: 'local-mcp',
        sutraflowRelevance: 'Sub-second search across 145+ WCAB En Banc precedents, 8 CCR rules, and California Labor Code sections.',
        tags: ['rag', 'retrieval', 'legal-research', 'cortex']
    },
    {
        id: 'nemo-guardrails',
        name: 'NeMo Guardrails Framework',
        category: 'ai-ml',
        subcategory: 'Safety & Policy Rails',
        description: 'Programmable dialog rails ensuring LLM responses stay topical, factual, and strictly compliant with legal and ethics standards.',
        capabilities: ['Topical Rails', 'Execution Guards', 'Hallucination Detection', 'Jailbreak Shield'],
        docsUrl: 'https://build.nvidia.com/skills/nemo-guardrails',
        integrationMethod: 'python-subshell',
        sutraflowRelevance: 'Enforces Cal Bar Ethics Op. 2024-208 and prevents hallucinated citations in 28-line judicial pleadings.',
        tags: ['security', 'guardrails', 'ethics', 'zero-hallucination']
    },
    {
        id: 'nemo-curator',
        name: 'NeMo Curator Corpus Processing',
        category: 'ai-ml',
        subcategory: 'Dataset Engineering',
        description: 'Scalable data curation library for filtering, deduplicating, and synthesizing high-quality instruction datasets for local fine-tuning.',
        capabilities: ['Document Deduplication', 'Quality Scoring', 'PII/PHI Scrubbing', 'Synthetic Q&A Generation'],
        docsUrl: 'https://build.nvidia.com/skills/nemo-curator',
        integrationMethod: 'python-subshell',
        sutraflowRelevance: 'Prepares law firm historical briefs and conformed pleadings for continuous QLoRA training on local RTX 4090.',
        tags: ['curation', '4090-training', 'datasets', 'unsloth']
    },
    {
        id: 'tensorrt-llm-accelerator',
        name: 'TensorRT-LLM Inference Optimizer',
        category: 'ai-ml',
        subcategory: 'Inference Acceleration',
        description: 'Compiles and executes LLMs with custom kernel fusions, in-flight batching, and FP8/INT4 quantization for ultra-high throughput.',
        capabilities: ['FP8 Quantization', 'In-flight Batching', 'KV-Cache Management', 'Custom CUDA Kernels'],
        docsUrl: 'https://build.nvidia.com/skills/tensorrt-llm',
        integrationMethod: 'python-subshell',
        sutraflowRelevance: 'Enables real-time 120-token/s local reasoning on workstation RTX 4090 with zero cloud cost.',
        tags: ['tensorrt', 'local-gpu', 'speed', 'quantization']
    },
    {
        id: 'multimodal-document-vision',
        name: 'NeMo Multimodal Document Understanding',
        category: 'ai-ml',
        subcategory: 'Vision-Language OCR',
        description: 'Parses complex tables, dense legal text, signature blocks, and official DWC state stamps from scanned PDF exhibits.',
        capabilities: ['Table Extraction', 'Form Key-Value Matching', 'Handwriting OCR', 'Layout Analysis'],
        docsUrl: 'https://build.nvidia.com/skills/multimodal-document-vision',
        integrationMethod: 'nim-api',
        sutraflowRelevance: 'Ingests messy scanned medical records, QME reports, and DWC-1 claim forms directly into structured case facts.',
        tags: ['ocr', 'vision', 'pdf-extraction', 'medical-legal']
    },

    // --- Accelerated Computing (41+ catalog) ---
    {
        id: 'cudf-gpu-dataframe',
        name: 'cuDF GPU Accelerated DataFrames',
        category: 'accelerated-computing',
        subcategory: 'RAPIDS Data Science',
        description: 'Drop-in GPU acceleration for Pandas DataFrames, processing millions of ledger rows up to 50x faster on CUDA.',
        capabilities: ['GPU Pandas API', 'Instant CSV/Parquet Parsing', 'Group-By Aggregations', 'Zero-Memory Copy'],
        docsUrl: 'https://build.nvidia.com/skills/cudf',
        integrationMethod: 'python-subshell',
        sutraflowRelevance: 'Audits multi-year DOS medical billing ledgers (10,000+ line items) and calculates LC § 4622 10% penalty & 7% interest instantaneously.',
        tags: ['pandas', 'gpu', 'billing-audit', 'lien-math']
    },
    {
        id: 'cugraph-network-analytics',
        name: 'cuGraph Entity & Relationship Graph',
        category: 'accelerated-computing',
        subcategory: 'Graph Analytics',
        description: 'GPU-accelerated graph analysis algorithms (PageRank, Louvain clustering, pathfinding) for uncovering complex entity networks.',
        capabilities: ['Entity Network Mapping', 'Community Detection', 'Shortest Path Discovery', 'Hidden Link Identification'],
        docsUrl: 'https://build.nvidia.com/skills/cugraph',
        integrationMethod: 'python-subshell',
        sutraflowRelevance: 'Dismantles multi-employer shell games, general/special employment finger-pointing, and PEO staffing liability webs under LC § 2810.3.',
        tags: ['graph-analytics', 'shell-game', 'peo-audit', 'liability']
    },
    {
        id: 'cuopt-combinatorial-scheduler',
        name: 'cuOpt Route & Logistics Optimizer',
        category: 'accelerated-computing',
        subcategory: 'Operations Research',
        description: 'World-record combinatorial optimization engine for complex scheduling, resource allocation, and multi-constraint planning.',
        capabilities: ['Constraint Satisfaction', 'Calendar Optimization', 'Resource Matching', 'Travel Time Minimization'],
        docsUrl: 'https://build.nvidia.com/skills/cuopt',
        integrationMethod: 'nim-api',
        sutraflowRelevance: 'Optimizes doctor deposition schedules, attorney courtroom trial appearances across 24 WCAB district offices, and 10-day statutory strike windows.',
        tags: ['calendaring', 'optimization', 'court-schedule', 'qme-strikes']
    },

    // --- Physical AI (76+ catalog) ---
    {
        id: 'isaac-sim-ergonomics-reconstruction',
        name: 'Isaac Sim Physical & Workplace Simulation',
        category: 'physical-ai',
        subcategory: 'Robotics & Physics Simulation',
        description: 'Physically accurate simulation of human kinematics, repetitive motion stress, and industrial machinery dynamics.',
        capabilities: ['Kinematic Ergonomic Modeling', 'Biomechanical Stress Calculation', 'Accident Trajectory Reconstruction'],
        docsUrl: 'https://build.nvidia.com/skills/isaac-sim',
        integrationMethod: 'instruction-skill',
        sutraflowRelevance: 'Visualizes and verifies mechanism of injury (DOI) in cumulative trauma (CT) claims and catastrophic machine injuries.',
        tags: ['ergonomics', 'accident-reconstruction', 'biomechanics', 'trial-exhibit']
    }
];

// ----------------------------------------------------------------------------
// 3. NVIDIA NIM AGENT BLUEPRINTS (ENTERPRISE REFERENCE WORKFLOWS)
// ----------------------------------------------------------------------------
export const NVIDIA_AGENT_BLUEPRINTS: NvidiaAgentBlueprint[] = [
    {
        id: 'multimodal-pdf-data-extraction',
        title: 'Multimodal PDF & Document Data Extraction Blueprint',
        category: 'document-intelligence',
        purpose: 'Production-ready end-to-end pipeline for extracting structured facts, tables, checkboxes, and metadata from messy legal & medical PDFs.',
        keyComponents: [
            'NeMo Document Ingestion Microservice',
            'Vision LLM (Nemotron-3.5-Super-VL-120b)',
            'Structured JSON Schema Validator',
            'Bates-stamping & OCR Confidence Scorer'
        ],
        nimDependencies: ['nemotron-3.5-super-vl-120b-a12b', 'nv-embedqa-e5-v5'],
        sutraflowUseCases: [
            'Instant 2,000-page medical record chronology compilation',
            'Automated DWC-1 claim form and Application for Adjudication data extraction',
            'EAMS FileNet P8 docket harvesting and lien bill reconciliation'
        ],
        docsUrl: 'https://build.nvidia.com/blueprints/multimodal-pdf-data-extraction'
    },
    {
        id: 'enterprise-rag-grounded-search',
        title: 'Enterprise RAG & Hybrid Knowledge Retrieval Blueprint',
        category: 'enterprise-rag',
        purpose: 'Scalable, hallucination-free retrieval system combining dense semantic embeddings with sparse BM25 keyword matching and cross-encoder reranking.',
        keyComponents: [
            'NeMo Retriever Text Embedding NIM',
            'NeMo Retriever Reranking NIM',
            'Milvus / Qdrant Vector Store Integration',
            'Self-Reflective Query Decomposition'
        ],
        nimDependencies: ['nv-embedqa-e5-v5', 'nv-rerankqa-mistral-4b-v3'],
        sutraflowUseCases: [
            'Verbatim quoting of California Labor Code and 8 CCR concordance rules',
            '145+ Landmark WCAB En Banc decision retrieval with zero factual drift',
            'Client fact-file cross-referencing without cross-matter contamination'
        ],
        docsUrl: 'https://build.nvidia.com/blueprints/enterprise-rag'
    },
    {
        id: 'deep-researcher-agent',
        title: 'Deep Researcher Autonomous Agent Blueprint',
        category: 'research',
        purpose: 'Autonomous multi-agent system executing recursive multi-hop investigation across internet sources, academic databases, and private vaults.',
        keyComponents: [
            'ReAct Orchestrator Loop',
            'Tavily / Search API Integration',
            'Source Credibility & Bias Auditor',
            'Executive Briefing Synthesis Engine'
        ],
        nimDependencies: ['nemotron-3.5-lightning-30b-a3b', 'deepseek-v4.1-flash'],
        sutraflowUseCases: [
            'QME/AME cross-examination dossier assembly (curriculum vitae, prior trial testimony, specialty bias)',
            'Carrier defense tactics analysis and claims administrator audit',
            'California State Procurement (Cal eProcure) competitor proposal and bid scoring analysis'
        ],
        docsUrl: 'https://build.nvidia.com/blueprints/deep-researcher-agent'
    },
    {
        id: 'vulnerability-and-code-security',
        title: 'Vulnerability Analysis & Safe Execution Blueprint',
        category: 'security',
        purpose: 'Automated static, runtime, and semantic auditing of code, tool executions, and external dependencies with automated remediation.',
        keyComponents: [
            'NemoClaw OpenShell Sandbox',
            'AST & Semantic Vulnerability Scanner',
            'Zero-PHI Data Loss Prevention (DLP) Filter',
            'Execution Trace Policy Enforcer'
        ],
        nimDependencies: ['nemotron-3.5-lightning-30b-a3b'],
        sutraflowUseCases: [
            'Zero-Sanction Certificate verification under LC § 5813 & CCP § 128.7 prior to court filing',
            'Sandboxed execution of custom user calculation scripts in SutraFlow Workbench',
            'Sanitization of law firm documents prior to cloud inference'
        ],
        docsUrl: 'https://build.nvidia.com/blueprints/vulnerability-analysis'
    },
    {
        id: 'digital-human-voice-hud',
        title: 'Digital Human & Real-Time Audio Agent Blueprint',
        category: 'voice-digital-human',
        purpose: 'Ultra-low-latency real-time voice capture, streaming transcription, and interactive persona reasoning for virtual courtroom and deposition support.',
        keyComponents: [
            'Riva Speech-to-Text NIM (Sub-150ms)',
            'Riva Text-to-Speech NIM (Natural prosody)',
            'Audio Stream Multiplexer',
            'Live HUD Discrepancy Radar'
        ],
        nimDependencies: ['riva-asr-parakeet-1.1b', 'riva-tts-fastpitch'],
        sutraflowUseCases: [
            'Live deposition voice capture and real-time medical report discrepancy radar',
            'Hands-free attorney dictation for 28-line petition paragraphs',
            'Virtual client intake interviews with automated Spanish-to-English translation'
        ],
        docsUrl: 'https://build.nvidia.com/blueprints/digital-human'
    }
];

// ----------------------------------------------------------------------------
// 4. NVIDIA NIM INFERENCE ENDPOINTS & MODEL REGISTRY
// ----------------------------------------------------------------------------
export const NVIDIA_NIM_MODELS: NvidiaNimModel[] = [
    {
        id: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
        name: 'NVIDIA Nemotron 3.5 Super VL 120B',
        provider: 'nvidia',
        contextWindow: 131072,
        modalities: ['text', 'vision'],
        endpointUrl: 'https://integrate.api.nvidia.com/v1',
        recommendedTask: 'Complex multimodal legal reasoning, scanned exhibit analysis, and multi-document synthesis.',
        activeInSutraflow: true
    },
    {
        id: 'nvidia/nemotron-3.5-lightning-30b-a3b',
        name: 'NVIDIA Nemotron 3.5 Lightning 30B',
        provider: 'nvidia',
        contextWindow: 131072,
        modalities: ['text', 'code'],
        endpointUrl: 'https://integrate.api.nvidia.com/v1',
        recommendedTask: 'High-speed autonomous ReAct tool-calling, statutory deadline calculations, and JIT toolsmithing.',
        activeInSutraflow: true
    },
    {
        id: 'nvidia/Nemotron-3-Ultra-550b-a55b',
        name: 'NVIDIA Nemotron 3 Ultra 550B (Nebius)',
        provider: 'nvidia',
        contextWindow: 65536,
        modalities: ['text'],
        endpointUrl: 'https://api.studio.nebius.ai/v1',
        recommendedTask: 'Master legal drafting, Supreme Court / En Banc brief synthesis, and nuclear trial briefs.',
        activeInSutraflow: true
    },
    {
        id: 'deepseek-ai/deepseek-v4.1-flash',
        name: 'DeepSeek v4.1 Flash',
        provider: 'deepseek',
        contextWindow: 65536,
        modalities: ['text', 'code'],
        endpointUrl: 'https://integrate.api.nvidia.com/v1',
        recommendedTask: 'Instant document formatting, draft cleanup, and code generation within workbench deliverable canvas.',
        activeInSutraflow: true
    }
];

// ----------------------------------------------------------------------------
// 5. NVIDIA PLAYBOOKS CATALOG
// ----------------------------------------------------------------------------
export const NVIDIA_PLAYBOOKS: NvidiaPlaybook[] = [
    {
        id: 'nemoclaw-openshell-deployment',
        title: 'NemoClaw: Deploying Safe Autonomous Agents with OpenShell',
        targetHardware: 'Local Workstation / RTX 4090 / Cloud VM',
        summary: 'One-command provisioning of OpenShell security runtime, isolating agent file operations, credential storage, and outbound network traffic.',
        docsUrl: 'https://build.nvidia.com/playbooks/nemoclaw'
    },
    {
        id: 'local-rtx4090-nim-serving',
        title: 'Workstation NIM: Air-Gapped Model Serving on Single RTX 4090 (24GB)',
        targetHardware: 'NVIDIA GeForce RTX 4090 (24GB VRAM, CUDA 13.1)',
        summary: 'Running containerized Nemotron 30B or Qwen 27B locally via vLLM / TensorRT-LLM with zero cloud dependency and strict PHI compliance.',
        docsUrl: 'https://build.nvidia.com/playbooks/local-workstation-nim'
    },
    {
        id: 'enterprise-rag-fine-tuning',
        title: 'Domain Adaptation & Fine-Tuning with NeMo Curator & Unsloth',
        targetHardware: 'RTX 4090 / NVIDIA DGX',
        summary: 'Step-by-step curriculum for curating legal corpora, building instruction pairs, and fine-tuning QLoRA adapters for specialized legal practices.',
        docsUrl: 'https://build.nvidia.com/playbooks/enterprise-fine-tuning'
    }
];

// ----------------------------------------------------------------------------
// 6. HELPER & QUERY METHODS FOR SUTRAFLOW CORTEX
// ----------------------------------------------------------------------------
export class NvidiaEcosystemRegistry {
    private static instance: NvidiaEcosystemRegistry;

    public static getInstance(): NvidiaEcosystemRegistry {
        if (!NvidiaEcosystemRegistry.instance) {
            NvidiaEcosystemRegistry.instance = new NvidiaEcosystemRegistry();
        }
        return NvidiaEcosystemRegistry.instance;
    }

    public getSkillsByCategory(category: NvidiaSkill['category']): NvidiaSkill[] {
        return NVIDIA_AGENTIC_SKILLS.filter(s => s.category === category);
    }

    public getSkillById(id: string): NvidiaSkill | undefined {
        return NVIDIA_AGENTIC_SKILLS.find(s => s.id === id);
    }

    public getAllBlueprints(): NvidiaAgentBlueprint[] {
        return NVIDIA_AGENT_BLUEPRINTS;
    }

    public getBlueprintById(id: string): NvidiaAgentBlueprint | undefined {
        return NVIDIA_AGENT_BLUEPRINTS.find(b => b.id === id);
    }

    public getActiveModels(): NvidiaNimModel[] {
        return NVIDIA_NIM_MODELS.filter(m => m.activeInSutraflow);
    }

    public getNemoClawConfig(): NemoClawConfig {
        return NEMOCLAW_SOVEREIGN_CONFIG;
    }

    public getAllPlaybooks(): NvidiaPlaybook[] {
        return NVIDIA_PLAYBOOKS;
    }
}

export const nvidiaEcosystem = NvidiaEcosystemRegistry.getInstance();

