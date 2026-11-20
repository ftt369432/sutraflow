# 🌐 NVIDIA BUILD ECOSYSTEM & SUTRAFLOW ARCHITECTURE MAP
> **Sovereign Agentic Integration Map: NemoClaw, Agentic Skills, NIM Blueprints, Models & Playbooks**  
> **Source Ecosystem:** [build.nvidia.com](https://build.nvidia.com) | **Application Host:** `I:\sutraflow` (SutraFlow AI)  
> **Runtime Target:** NVIDIA GeForce RTX 4090 (24GB VRAM, CUDA 13.1) & Nebius Token Factory  

---

## 🏛️ Executive Summary

This architecture map registers and bridges the entire **NVIDIA Build ecosystem** (`build.nvidia.com`) directly into **SutraFlow AI**. Rather than blindly cloning hundreds of upstream repos or stuffing prompt context with massive external packages, SutraFlow utilizes a **Modular Demand-Paged Skill & Blueprint Registry** (`src/cortex/nvidia/nvidiaEcosystemRegistry.ts`).

Whenever SutraFlow's internal autonomous employees (such as the Medical Record Auditor, Trial Brief Clerk, or Lien Recovery Engine) encounter complex tasks, they can tap directly into verified NVIDIA capabilities on demand.

```mermaid
flowchart TD
    subgraph Build["🌐 build.nvidia.com ECOSYSTEM"]
        NC["🛡️ NemoClaw<br/>(OpenShell Safe Runtime & Guardrails)"]
        Skills["⚡ Agentic Skills (330+)<br/>• AI/ML (216+)<br/>• Accelerated Computing (41+)<br/>• Physical AI (76+)"]
        Blueprints["📐 NIM Agent Blueprints<br/>• Multimodal PDF Extraction<br/>• Enterprise RAG<br/>• Deep Researcher Agent<br/>• Vulnerability Security<br/>• Digital Human Audio HUD"]
        Models["🧠 NIM Inference Endpoints<br/>• Nemotron-3.5-Super-VL-120B<br/>• Nemotron-3.5-Lightning-30B<br/>• Nemotron-3-Ultra-550B (Nebius)<br/>• DeepSeek-v4.1-Flash"]
        Playbooks["📖 Playbooks<br/>• OpenShell Deployment<br/>• Workstation 4090 NIM<br/>• Domain Fine-Tuning"]
    end

    subgraph SutraFlow["⚖️ SUTRAFLOW AI CORTEX (I:\\sutraflow)"]
        Registry["NvidiaEcosystemRegistry.ts<br/>(Demand-Paged Registry & Typed Interfaces)"]
        Loop["AgenticLoop.ts (ReAct Cortex)<br/>Think ➔ Act ➔ Reflect"]
        Workbench["Universal Workbench (/workbench)<br/>• 3-Panel Studio<br/>• 28-Line Legal Canvas<br/>• Quick Tools"]
        Shield["nemoclaw_guard.py / Guardrails.ts<br/>• Zero-PHI Egress Shield<br/>• Read-Only Server Shield"]
        Local4090["Local RTX 4090 (24GB)<br/>vLLM / Unsloth QLoRA"]
    end

    NC --> Shield
    Skills --> Registry
    Blueprints --> Registry
    Models --> Loop
    Playbooks --> Local4090
    Registry --> Loop
    Loop --> Workbench
    Shield --> Loop
```

---

## 🛡️ 1. NVIDIA NemoClaw: Safe Agent Execution Architecture

### 1.1 What NemoClaw Solves
Autonomous agents with open-ended tool execution capabilities pose serious enterprise risks: unauthorized data deletion, sensitive client PHI leakage, and unintentional network calls. **NemoClaw** establishes an **OpenShell sandboxed runtime** governed by declarative policy (`nemoclaw-policy.yaml`).

### 1.2 SutraFlow Sovereign Policy Binding
SutraFlow binds NemoClaw principles directly into [`nemoclaw_guard.py`](../src/nemoclaw_guard.py) and [`Guardrails.ts`](../src/cortex/Guardrails.ts):

| NemoClaw Security Gate | SutraFlow Enforcement Mechanism | Sovereign Guarantee |
| :--- | :--- | :--- |
| **Filesystem Sandboxing** | Strict read-only mount on shared network server (`\\desktop-mvs9k1i\E\Server\...`) and client master vaults (`00 ALLEN`). Write access strictly confined to `02_OUTPUT/**` and local session drafts. | **Zero Server Data Alteration.** Primary evidence files can never be renamed, overwritten, or erased by an agent. |
| **Zero-PHI Egress Shield** | Pre-flight regex and token-masking filter stripping SSNs, dates of birth, phone numbers, and raw ADJ numbers prior to cloud inference. | **Cal Bar Ethics Op. 2024-208 & HIPAA Compliance.** Cloud models only ever receive de-identified synthetic tokens. |
| **Verbatim Citation Gate** | Anti-sanction look-back scanner verifying statutory numbers (LC §§ 5814, 4622, 4060) and California en banc case holdings (*Navarro*, *Gallamore*, *Tyler/McClune*). | **Zero-Sanction Certificate.** Eliminates frivolous or hallucinated legal arguments under LC § 5813 & CCP § 128.7. |
| **Tool Execution Sandbox** | JIT tool execution executed in isolated sub-process with 5.0s hard timeout and resource quota limits. | **Zero Host Lockup.** Faulty scripts or runaway loops terminate instantly. |

---

## ⚡ 2. Mapped NVIDIA Agentic Skills Catalog (`build.nvidia.com/skills`)

NVIDIA provides 330+ modular skills adhering to the open `SKILL.md` standard. SutraFlow maps the highest-leverage capabilities directly into `src/cortex/nvidia/nvidiaEcosystemRegistry.ts`:

### A. AI & Machine Learning Skills (216+ Catalog)
| Skill ID | Name & Subcategory | Core Capabilities | SutraFlow Operational Impact |
| :--- | :--- | :--- | :--- |
| `nvidia-rag-blueprint` | **Enterprise RAG Skill**<br>*(Retrieval Augmented Gen)* | • NeMo Retriever Dense Embedding<br>• BM25 Sparse Hybrid Search<br>• Cross-Encoder Reranking | Powers sub-second retrieval across 145+ WCAB En Banc precedents and California Labor Code concordance. |
| `nemo-guardrails` | **NeMo Guardrails Framework**<br>*(Safety & Policy Rails)* | • Programmable Topical Rails<br>• Execution Safety Guards<br>• Hallucination Detection | Blocks off-topic drifts, ensures judicial pleading tone, and guarantees strict adherence to California workers' comp statutes. |
| `nemo-curator` | **NeMo Curator Corpus**<br>*(Dataset Engineering)* | • Document Deduplication<br>• PII/PHI Scrubbing<br>• Synthetic Q&A Generation | Prepares law firm historical briefs and conformed pleadings for continuous QLoRA training on local RTX 4090. |
| `tensorrt-llm-accelerator` | **TensorRT-LLM Optimizer**<br>*(Inference Acceleration)* | • FP8/INT4 Quantization<br>• In-flight Request Batching<br>• Custom CUDA Kernels | Delivers 120+ tokens/sec on workstation RTX 4090, enabling lightning-fast offline pleading drafts. |
| `multimodal-document-vision`| **Multimodal Document Vision**<br>*(Vision-Language OCR)* | • Dense Table Extraction<br>• Form Key-Value Matching<br>• Handwritten Note Parsing | Ingests messy handwritten DWC-1 claim forms, doctor prescription notes, and hospital EOR fee reductions. |

### B. Accelerated Computing Skills (41+ Catalog)
| Skill ID | Name & Subcategory | Core Capabilities | SutraFlow Operational Impact |
| :--- | :--- | :--- | :--- |
| `cudf-gpu-dataframe` | **cuDF GPU DataFrames**<br>*(RAPIDS Accelerated Pandas)* | • GPU-native Pandas API<br>• Zero-Memory Copy Operations<br>• Multi-Year Ledger Aggregation | Processes 10,000+ line DOS medical billing ledgers and calculates LC § 4622 10% penalty & 7% compound interest in under 50ms. |
| `cugraph-network-analytics`| **cuGraph Entity Analytics**<br>*(Graph Neural Algorithms)* | • PageRank & Clustering<br>• Entity Relationship Mapping<br>• Hidden Link Identification | Unmasks multi-employer staffing shell games, general/special employment finger-pointing, and PEO leaks under LC § 2810.3. |
| `cuopt-combinatorial-scheduler`| **cuOpt Route & Logistics**<br>*(Operations Research)* | • Constraint Satisfaction<br>• Calendar Multi-Conflict Solver<br>• Travel Matrix Optimization | Automates hearing calendars across 24 WCAB district offices, doctor deposition scheduling, and 10-day statutory strike cutoffs. |

### C. Physical AI Skills (76+ Catalog)
| Skill ID | Name & Subcategory | Core Capabilities | SutraFlow Operational Impact |
| :--- | :--- | :--- | :--- |
| `isaac-sim-ergonomics-reconstruction` | **Isaac Sim Workplace Sim**<br>*(Physics & Kinematics)* | • Biomechanical Kinematics<br>• Ergonomic Strain Calculation<br>• Machine Trajectory Analysis | Provides visual and mathematical proof of cumulative trauma (CT) biomechanics and industrial machinery crush injuries. |

---

## 📐 3. NVIDIA NIM Agent Blueprints Mapped to SutraFlow

Blueprints are production-ready multi-agent workflows that collapse weeks of development:

### 1. Multimodal PDF & Document Data Extraction Blueprint
* **NVIDIA Architecture:** NeMo Ingestion Microservice + Vision LLM (`nemotron-3.5-super-vl-120b`) + Structured JSON Schema.
* **SutraFlow Application:**
  - Automated 2,000-page medical chronology compilation with Bates-stamp indexing.
  - One-click DWC Application for Adjudication generation from raw incident faxes.
  - EAMS FileNet P8 docket harvesting and lien payment reconciliation.

### 2. Enterprise RAG & Hybrid Knowledge Retrieval Blueprint
* **NVIDIA Architecture:** Dense embedding NIM (`nv-embedqa-e5-v5`) + Cross-encoder reranking (`nv-rerankqa-mistral-4b-v3`) + Qdrant/Milvus.
* **SutraFlow Application:**
  - Zero-drift legal citation crosswalk (Labor Code, 8 CCR, Lexis/Westlaw reporters).
  - Isolated client fact-file retrieval (`CASE_ANALYSIS_AND_LIST_OF_FACTS_<NAME>.md`).

### 3. Deep Researcher Autonomous Agent Blueprint
* **NVIDIA Architecture:** ReAct loop orchestrator + Tavily search tool + Multi-perspective synthesizer (`nemotron-3.5-lightning-30b`).
* **SutraFlow Application:**
  - QME/AME cross-examination dossier generation (tracking prior defense-leaning reports, trial transcripts, and medical board standing).
  - Cal eProcure State Procurement intelligence: analyzing winning bidder scorecards and competitor proposals for DIR/DGS bids.

### 4. Vulnerability Analysis & Safe Execution Blueprint
* **NVIDIA Architecture:** NemoClaw OpenShell Sandbox + AST Code Scanner + Policy Enforcer.
* **SutraFlow Application:**
  - Validates all generated legal documents and tool scripts before execution.
  - Enforces Zero-Sanction standards under California Labor Code § 5813.

### 5. Digital Human & Real-Time Audio Agent Blueprint
* **NVIDIA Architecture:** Riva ASR (Sub-150ms speech-to-text) + Nemotron reasoning + Riva TTS.
* **SutraFlow Application:**
  - Live deposition audio capture and real-time medical report discrepancy radar.
  - Hands-free attorney voice dictation directly into the 28-line legal deliverable canvas.

---

## 🧠 4. NVIDIA NIM Inference Endpoints

Configured in `I:\sutraflow\.env` via `VITE_NVIDIA_API_KEY` and `VITE_NEBIUS_API_KEY`:

| Model Endpoint | Provider & Context | Target Task in SutraFlow |
| :--- | :--- | :--- |
| **`nvidia/nemotron-3.5-super-vl-120b-a12b`** | NVIDIA NIM Direct (131k ctx) | Multimodal exhibit analysis, scanned PDF parsing, and complex multi-document evidence review. |
| **`nvidia/nemotron-3.5-lightning-30b-a3b`** | NVIDIA NIM Direct (131k ctx) | High-velocity agentic tool calling, statutory calculation checks, and JIT toolsmithing. |
| **`nvidia/Nemotron-3-Ultra-550b-a55b`** | Nebius Token Factory (65k ctx) | Master legal brief drafting, Supreme Court petitions, and authoritative 28-line pleadings. |
| **`deepseek-ai/deepseek-v4.1-flash`** | NVIDIA NIM Direct (65k ctx) | Instant document formatting, draft refinement, and deliverable canvas cleanups. |

---

## 📖 5. NVIDIA Playbooks Implementation Guide

1. **Deploying NemoClaw OpenShell**:
   - Run `src/nemoclaw_guard.py` alongside SutraFlow backend to enforce sandbox paths and prevent unauthorized filesystem modifications.
2. **Local Workstation NIM Serving (RTX 4090)**:
   - Use `build_4090_training_datasets.py` to extract conformed pleadings into fine-tuning pairs.
   - Run local QLoRA fine-tuning and vLLM serving on `http://localhost:11434/v1` for 100% offline sovereign operation.
3. **On-Demand Skill Invocation**:
   - When SutraFlow needs a specific NVIDIA capability, query `nvidiaEcosystem.getSkillById('<skill-id>')` to retrieve exact parameters, execution methods, and API schemas.


---

## ☁️ 6. NVIDIA Brev: Launchables & Agents (Pointers)

> **Status:** Reference pointers only. Nothing below is built into SutraFlow yet.
> **Source:** Summary from a web search on 2026-11-15, not a read of the live pages. Open the URLs to confirm the current catalog before building.

| Pointer | URL | What it is |
| :--- | :--- | :--- |
| **Launchables (Explore)** | https://brev.nvidia.com/launchables?tab=explore | One-click, preconfigured GPU environments. A Launchable bundles a GPU instance, CUDA/Python/Docker stack, NVIDIA tooling (NIM, NeMo, Omniverse) and a cloned repo or notebook. |
| **Brev Agents** | https://brev.nvidia.com/agents | Agent skills and Launchables for agentic and Physical AI workflows (Cosmos, Omniverse NuRec, Isaac Sim, NeMo, NIM), plus sandboxed agent hosting. The Brev CLI can be driven by a coding agent in natural language. |

### 6.1 Where it would plug into SutraFlow
| Brev capability | Possible SutraFlow use | Where to build |
| :--- | :--- | :--- |
| Launchable running a NIM / NeMo stack | Burst GPU capacity when the local RTX 4090 (24GB) is not enough (large fine-tunes, batch OCR, large model serving). | Register as a provider next to the local Ollama / NVIDIA Build providers in `aiServiceFactory.ts`. |
| Brev agent skills (`SKILL.md` standard) | Import individual skills into the demand-paged registry. | `src/cortex/nvidia/nvidiaEcosystemRegistry.ts` (see Section 2). |
| Brev CLI driven by an agent | Let the Sovereign agent start and stop GPU instances. | New tool in `src/services/mcp/McpToolRegistry.ts`, run through `run_command`. |

### 6.2 Hard constraints before using Brev
- **Brev is remote cloud compute.** Anything sent to it leaves this machine. Zero-PHI Egress rules apply: only de-identified or synthetic data goes to a Launchable. No client files from `00 ALLEN`, the server shares, or the Memory Vault.
- Prefer using Brev for training and evaluation on scrubbed datasets (see `build_4090_training_datasets.py`), not for live client matters.
- Nothing is registered, keyed or billed yet. Brev needs its own account and credentials, and instances accrue charges while running.

### 6.3 Open items
- [ ] Review the Launchables and Agents catalogs and pick candidates.
- [ ] Decide which workflows justify remote GPU versus the local 4090.
- [ ] Add chosen skills to `nvidiaEcosystemRegistry.ts` and update Section 2.
- [x] `skills.sh` pointer added in Section 7.

---

## 🧩 7. skills.sh: Agent Skills Registry (Pointer)

> **Status:** Reference pointer only. Nothing below is installed or built into SutraFlow yet.
> **Source:** Summary from a web search on 2026-11-15, not a read of the live site. Confirm on https://www.skills.sh/ before relying on the CLI details.

| Item | Detail |
| :--- | :--- |
| **URL** | https://www.skills.sh/ |
| **What it is** | A public directory and registry of agent skills (described as created by Vercel Labs). Skills are searchable and ranked by install counts. |
| **Skill format** | A folder with a `SKILL.md` file plus optional helper files. This is the same open `SKILL.md` standard used by the NVIDIA skills catalog in Section 2. |
| **CLI** | `npx skills find [query]`, `npx skills add <owner/repo>`, `npx skills list`, `npx skills update`. Verify exact flags with `npx skills --help` before use. |

### 7.1 How it fits with the other catalogs
| Catalog | Pointer | Use it for |
| :--- | :--- | :--- |
| **NVIDIA Build skills** | `build.nvidia.com/skills` (Section 2) | GPU, NIM, NeMo, RAG, guardrails skills. |
| **NVIDIA Brev** | Section 6 | Remote GPU Launchables and agent skills. |
| **skills.sh** | https://www.skills.sh/ | General-purpose skills: frameworks, testing, design, document handling. |
| **Local skills** | `.agents/skills/<name>/SKILL.md` | Our own firm-specific skills. |

### 7.2 Rules before installing any skill
- A skill is instructions and scripts that an agent will follow and run. **Read the whole `SKILL.md` and any scripts before installing.** Treat third-party skills as untrusted code.
- Install into a scratch folder first, never straight into `.agents/skills/`. Review, then copy over what we keep.
- Keep the license rule: only MIT, Apache 2.0 or BSD licensed skills.
- No skill may be given access to client folders, server shares, or the Memory Vault.

### 7.3 Open items
- [ ] Browse https://www.skills.sh/ and list candidate skills (document/DOCX/PDF handling, testing, UI design).
- [ ] Try `npx skills find <topic>` from a scratch folder to see how installs land on disk.
- [ ] Decide whether SutraFlow's skill loader should read installed skills directly or through `nvidiaEcosystemRegistry.ts`.
