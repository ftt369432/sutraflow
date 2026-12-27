# 🏛️ SutraFlow v2.2 — System Architecture & Sovereign HQ Blueprint (`G:\sutraflow`)

> **Canonical Repository:** `G:\sutraflow` (`https://github.com/ftt369432/sutraflow.git` — `main`)  
> **Legacy Comparison:** `G:\.sutraflow` is archived (Oct 2026 snapshot, 89 files behind `G:\sutraflow`)  
> **Last Updated:** November 13, 2026  

---

## 1. High-Level System Topology

```mermaid
flowchart LR
    subgraph UI["Sovereign HQ (/hq) & Universal Workbench (/workbench)"]
        Chat["MissionView.tsx\n(Chronological ReAct Feed + Continue Bar)"]
        Sidebar["HQSidebar.tsx\n(Drives, Assistants, .md Routines, Missions)"]
        Viewport["HQAnimateViewport.tsx\n(DocumentViewer + SovereignVisualizer Mermaid)"]
        Settings["SettingsModal.tsx\n(Dual Light/Dark System Config)"]
    end

    subgraph Orchestrator["Unbound Autonomous Cortex"]
        ReAct["SovereignAgentOrchestrator.ts\n(15-Turn Checkpoints + pausedSession)"]
        MCP["McpToolRegistry.ts\n(25 Native Sovereign Tools)"]
        Skills["SkillRegistry.ts\n(54+ Disk Skills & Workflows)"]
        Routines["routineStore.ts\n(Bidirectional .md Sync)"]
    end

    subgraph Disk["Local File System & Attached Vaults"]
        Workflows[".agents/workflows/*.md"]
        AgentSkills[".agents/skills/*/SKILL.md\n.agents/teams/*.md"]
        Brain["G:\\.genieflowai.brain\\\nH:\\My Drive\\.GENIEFLOW_MASTER\\"]
    end

    subgraph Inference["3-Tier Resilient Inference"]
        NIM1["Tier 1A: NVIDIA Build NIM\n(Nemotron-3-Ultra-550B / Super-120B)"]
        NIM2["Tier 1B: Fast Cloud Failover\n(nvidia/nemotron-3.5-lightning-30b-a3b)"]
        GPU["Tier 2: Local RTX 4090\n(Ollama :11434 — qwen3.8:27b)"]
    end

    Chat --> ReAct
    Sidebar <--> Routines
    Routines <--> Workflows
    ReAct --> MCP
    MCP <--> Workflows
    MCP <--> AgentSkills
    MCP <--> Brain
    MCP -- "sutraflow:create-canvas" --> Viewport
    ReAct --> NIM1
    NIM1 -- "Timeout / 5xx Failover" --> NIM2
    NIM2 -- "Offline Air-Gap" --> GPU
```

---

## 2. Core Architectural Modules (November 13, 2026)

### A. Unified Sovereign HQ (`src/pages/GenieFlowHQPage.tsx`)
* **Single-Bar Command Header:** Eliminated legacy `Chat | AI Team | Approvals` tab bloat and fake seed approvals (`aiEmployeeStore.ts`). Features `+ New Chat` and `↗ Viewport` toggle, with the single synced `<ChatModelSelector />` positioned directly above the chat input bar (with viewport collision padding so popovers never clip).
* **Modular Decomposition (<700 lines):**
  * `src/pages/GenieFlowHQPage.tsx` (`~654 lines`) — Core state, mission dispatch, and Viewport orchestration.
  * `src/components/hq/HQAnimateViewport.tsx` (`199 lines`) — Resizable right-hand split canvas (`38% | 50% | 70% | Maximize`) supporting multi-tab artifacts, 28-line pleadings (`DocumentViewer.tsx`), and live Mermaid diagrams (`SovereignVisualizer.tsx`).
  * `src/services/hq/hqDiskGrounding.ts` (`181 lines`) — Pre-flight disk grounding and viewport attachment resolution.

### B. Bidirectional `.md` Routine & Skill Engine
* **Disk Storage:** All routines live as standard Markdown files in `G:\sutraflow\.agents\workflows\<name>.md` (starting with `# ROUTINE: <NAME>.md` and `Trigger: <Schedule>`).
* **Vite Disk Endpoints (`vite.config.ts`):**
  * `GET /api/routines/dir` — Dynamically resolves `path.resolve(__dirname, '.agents', 'workflows')`.
  * `POST /api/routines/delete` — Safely deletes `.md` routine files within `.agents/workflows` (with strict path-traversal and `.md` extension guards).
* **Three Ways to Create or Edit Routines:**
  1. **In Chat:** Ask the agent to create or edit a routine; it uses `write_to_file` or `replace_file_content` on `.agents/workflows/<name>.md`, mounts it in the right-hand Viewport, and triggers `useRoutineStore.getState().syncFromDisk()`.
  2. **In `HQSidebar.tsx` (`Routines` Tab):** Hover-expandable sidebar with `+ New Routine`, `↻ Sync`, `▶ Run`, `✎ Edit`, Active/Pause switch, and `🗑 Delete`, plus click-to-view in the Viewport.
  3. **In `RoutineEditorModal.tsx`:** Includes the **AI Routine Architect** bar (`AI Write` & `Max Performance Polish`).

### C. Checkpoint-Continue ReAct Loop (`src/services/ai/SovereignAgentOrchestrator.ts`)
* **Pause & Ask-to-Continue (`pausedSession`):**
  * Executes in **15-step autonomous checkpoints** with per-tool output capping (`6,000` chars) and rolling context compaction (`preserveWindow = 6`).
  * When a mission reaches its 15-step checkpoint or experiences a cloud timeout, it saves `this.pausedSession` (`messages`, `writtenFiles`, `completedTurns`, `toolSummary`) and outputs a structured progress report with `<!-- SUTRAFLOW_CONTINUE_PROMPT -->`.
  * `MissionView.tsx` renders an interactive bar with **`▶ Continue Execution`** (`[CONTINUE_EXECUTION]`) and **`📝 Synthesize Findings Now`** (`[SYNTHESIZE_NOW]`) buttons so the user never loses progress.

### D. System Config Modal (`src/components/settings/SettingsModal.tsx`)
* Full **Light Mode & Dark Mode** high-contrast legibility across all 7 tabs (`General Preferences`, `AI Capabilities`, `Connectors & APIs`, `Skills & MCP Stack`, `Privacy & Security`, `Billing & Tiers`, `Diagnostics & SDK`).
* `SkillStackPanel.tsx` displays all **29 Core Unified MCP Tools** and **54+ Local `.agents/` Skills & Workflows** with live `Sync Disk` support.

---

## 3. November 18–21, 2026 Upgrades (Agent HQ, Tactile Bento UI & Orchestrator Hardening)

### A. Agent HQ & Tactile Sculpted Bento Design System
* **Renamed & Redesigned (`src/pages/GenieFlowHQPage.tsx`, `src/components/hq/AgentHQEmptyLaunchpad.tsx`):**
  * Replaced blank empty state with a 2-tray lifted **Agent HQ** Launchpad featuring MIT-licensed Microsoft Fluent 3D icons (`src/assets/icons/3d/`), 4 primary workflow cards (**Run Parallel Agents**, **Create Skill or Playbook**, **Organize & Upgrade Brain**, **Build Plan & Stay on Track**), 2 secondary chips (**Draft Deliverable**, **Deep Research & Audit**), and a live **Studio / Classic** switcher.
* **Reusable Tactile Surfaces & Living Animations (`src/index.css`):**
  * Added `.sutra-bento-tray` and `.sutra-sculpted-card` (tinted `#F3F5F8` / `#090B11` canvas behind lifted `#FFFFFF` / dark-glass trays, 4-layer physical shadows, top specular bevels, and inline SVG matte grain).
  * Added GPU-accelerated execution animations (`.sutra-shimmer-beam`, `.sutra-text-shimmer`, `.sutra-eq-bar`, `.sutra-rail-pulse`) in `ExecutionTraceCard.tsx` and `MissionView.tsx`.
* **Unified Floating Composer (`src/pages/HQCommandFooter.tsx`):**
  * Removed full-width footer slab/border and unified the borderless textarea, `+` menu, `ChatModelSelector` (`Local · qwen3.8:27b`), conditional Workflow/Pinned badges, Mic, and live **Stop / Pause** button into one floating `.sutra-bento-tray` composer.
* **Dynamic Right Dock & De-Cluttering (`src/components/layout/RightToolbar.tsx`, `AppLayout.tsx`):**
  * Removed redundant floating `CleanAssistantSidebar` popup.
  * Rebuilt `RightToolbar.tsx` as a theme-matched, collapsible **Tools & MCP Dock** with a **Workspace | Legal / WCAB** switcher and custom workflow pinning.

### B. Fullscreen Layout, Route Persistence & Electron Auto-Boot
* **Fullscreen & Zoom Stability (`src/components/layout/AppLayout.tsx`, `UniversalWorkbenchPage.tsx`, `ZoomControls.tsx`, `src/index.css`):**
  * Pinned `AppLayout` to `fixed inset-0` and normalized `html, body, #root` to `height: 100%` so fullscreen mode and `70%–100%` zoom never clip the chat composer or leave bottom gaps.
* **Route Persistence (`AppLayout.tsx`, `electron/main.ts`):**
  * Persists active route (`sutraflow_last_route` & `beforeunload` `sutraflow_restore_route`) across `Ctrl+R`, header Refresh, and Electron restarts, and preserves `validatedURL` on `did-fail-load`.
* **Zero-Friction Startup (`scripts/electron-dev.cjs`, `src/services/ai/aiService.ts`):**
  * `electron-dev.cjs` automatically spawns headless `ollama serve` on `127.0.0.1:11434` if not running.
  * Downgraded missing-Gemini-key log to `console.info` for 0-error local GPU boots.

### C. Hardened Multi-Model Orchestrator (`src/services/ai/SovereignAgentOrchestrator.ts`, `src/cortex/Heartbeat.ts`)
* **Local RTX 4090 SSE Streaming:** `stream: true` with `delta.tool_calls` accumulation, live `<think>` progress updates, 90s idle-only watchdog, and offline proxy stub rejection.
* **Seamless Cloud ↔ Local Switching:** Replaced retired `meta/llama-3.3-70b-instruct` (`410 Gone`) with active `nvidia/nemotron-3.5-lightning-30b-a3b`, wired `abortMission()` into both Cloud and Local `fetch` calls, and preserved full session history (`conversationHistory` + `pausedSession`) across model switches.
* **Anti-Loop & Cross-OS Path Guards:** Removed Nemotron-destabilizing frequency/presence penalties, scrubbed token repetition loops inside tool payloads, added a duplicate-write loop breaker (`fileWriteCounts`), and normalized stray Linux `/media/...` paths to Windows `AI_GENERATED_DOCS\...`.
* **GPU Contention Eliminated:** `Heartbeat` starts in **PAUSED** mode (`Autonomy: DISABLED`) and yields whenever `__sutraflowOrchestratorBusy` is active.

### D. Unified 29-Tool MCP Stack (`src/mcp_servers/sutra_mcp_unified.py`, `src/mcp_servers/web_mcp.py`, `mcp.json`)
* Created `web_mcp.py` (`web_search_duckduckgo`, `perplexity_research`, `web_fetch_markdown`, `playwright_browse`) and merged it into `sutra_mcp_unified.py` (**29 total tools** verified via `--list-tools-json`).
* Registered `sutra-web`, `playwright`, `web-fetch`, and `memory` in `mcp.json`.
* Added email `.trim()` and raw server diagnostics to `src/server/emailBackend.ts`.



---

## 5. Architecture Upgrade (December 17, 2026 — SutraFlow v2.6)

### A. Centralized AI Model & Tier Registry (`src/config/aiModels.ts`)
* Single point of entry (`MODEL_TIERS`) for swapping models across all Routines and agents as providers upgrade, deprecate, or during benchmarks/contests:
  * **`eco`**: Local RTX 4090 (`qwen3.8:27b` via Ollama `:11434`, `$0`)
  * **`fast`**: Gemini 3.1 Flash Lite (`gemini-3.1-flash-lite`, low credit)
  * **`deep`**: NVIDIA Nemotron 550B (`nvidia/nemotron-3-ultra-550b-a55b`, heavy legal reasoning)
  * **`contest`**: Contest / Custom Slot (`gemini-3-pro-preview`)
* `resolveRoutineModelTarget(routine)` automatically routes simple routines (email sorting, triage, tasks, calendar) to **`fast`** and heavy legal routines (EAMS, Recons, petitions, briefs, audits) to **`deep`**, with per-routine overrides in `RoutineEditorModal.tsx`.

### B. Parallel Background Routines & Scheduled Autonomy
* **Dedicated Mission per Routine (`GenieFlowHQPage.tsx`):** Clicking **Run** creates/reuses `Routine: <Title>` behind the scenes without hijacking the active chat or blocking other routines (`runningRoutineIds`).
* **Scheduled `Auto: LIVE` Execution (`src/cortex/Heartbeat.ts`):** Toggling **Auto: LIVE** in `HQSidebar.tsx` dispatches `sutraflow:autonomy-changed`, activates `Heartbeat`, and triggers active `.md` routines on their configured intervals (`Every 30 mins`, `Hourly`, `Daily`, `Weekly`, `Continuous`).
* **Live Run Reports & 1-Click Trace (`routineStore.ts`, `HQSidebar.tsx`, `LifeInActionSchedule.tsx`):** Persists `lastRunTimestamp`, `lastReceipt`, `lastRunModel`, `lastRunStatus`, and `lastRunMissionId`, pops a completion toast, and renders a **View Trace →** link on both Agent HQ and **Dashboard → Routines**.

### C. Universal Email & Tasks MCP Tools + Hardened IMAP Backend
* **Built-in Sovereign Tools (`src/services/mcp/McpToolRegistry.ts`):** Added `email_search_inbox`, `email_list_folders`, `email_create_folder`, `email_move_messages`, `list_tasks`, `create_task`, and `update_task` to `UNIVERSAL_EXTENSION_TOOLS` (and replaced the `manage_task` stub with real `taskService` operations).
* **IMAP Reliability (`src/server/emailBackend.ts`, `EmailPage.tsx`, `EmailContext.tsx`):**
  * Added `POST /api/email/:accountId/folders` (idempotent `imap.addBox`).
  * Added per-account IMAP concurrency limiter (`MAX_CONCURRENT_IMAP = 2`) to eliminate Gmail `Too many simultaneous connections` errors.
  * Upgraded IMAP search to `['OR', ['FROM', q], ['SUBJECT', q]]` + HTML-stripped word-boundary client filtering (eliminating substring false positives like `"challenge"` matching `"allen"`), plus a 1-click **"Search in All Mail"** fallback and automatic folder-fetch retry.

### D. Cloudflare Edge MCP & Arcade Cloud Gateway (`workers/mcp-gateway.ts`, `mcp.json`, `CloudMcpPage.tsx`)
* **`/mcp` (`CloudMcpPage.tsx`):** Added 1-click **Antigravity Config** (`~/.gemini/antigravity/mcp_config.json`) and **Claude Code / VS Code / Windsurf / Universal Streamable HTTP** (`https://sutraflow.us/mcp`) cards plus an **Installed Plugins & Gateways** section (`arcade`, `cloudflare`, `sutraflow-sovereign-vault`).
* **Pure-Cloud Email Proxy (`workers/mcp-gateway.ts`, `wrangler.jsonc`):** Mounted `/api/arcade/*` (`/status`, `/authorize`, `/execute`) and `/api/email/*` on Cloudflare Workers (`sutraflow-us`) ready to route Gmail & Microsoft Outlook Mail through Arcade once `ARCADE_API_KEY` is added via `wrangler secret put ARCADE_API_KEY`.

---

## 6. Architecture Upgrade (December 20–23, 2026 — SutraFlow v2.7 Sovereign Production)

> **Canonical Local Path:** `c:\00 apps\sutraflow` (`https://github.com/ftt369432/sutraflow.git` — `main`)  
> **Live Production Domain:** `https://sutraflow.us` (Cloudflare Worker `sutraflow-us`)  
> **Companion App:** Airship (`C:\00 apps\airship`, live dashboard at `https://airship-dashboard.pinnacleconsulting432.workers.dev`)

### A. Security Hardening & SOC 2-Aligned Proxy (`workers/mcp-gateway.ts`, `src/services/ai/NvidiaBuildService.ts`, `vite.config.ts`)
* **Zero Secret Keys in Frontend Bundle:** Removed `VITE_SUPABASE_SECRET_KEY` and renamed `VITE_NVIDIA_API_KEY` → `NVIDIA_API_KEY` (server-side only in `.env` and Cloudflare Worker Secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NVIDIA_API_KEY`). Verified 0 real `nvapi-` / `sb_secret_` tokens in `build/assets/*.js`.
* **Authenticated `/api/nvidia/*` Streaming Proxy:** Enforces Supabase session JWT verification (`401` when unauthenticated), strict CORS allowlist (`https://sutraflow.us`, `http://localhost:3000`), and 60 req/min per-IP rate limiting.

### B. Local RTX 4090 Sovereign Inference Stack (Ollama `:11434`)
* **Active Default Model:** **`qwen4-fable:35b-a3b`** (~33 GB, ~133.8 tok/s on RTX 4090; built by pairing `banyohavlusu23/Qwen4-35B-A3B-Fable-5-Coding-Distilled-GGUF` `IQ4_XS` with the 14.08 GB `per_layer_token_embd.weight` PLE tensor).
* **Retained Local Models:** `qwen4-fable:35b-a3b` (default), `qwen4:35b-a3b` (base fallback), `nomic-embed-text:latest` (274 MB RAG/SutraDrive embeddings). Legacy models purged.
* **Synced Across All Selectors:** `.env` (`VITE_LOCAL_MODEL=qwen4-fable:35b-a3b`), `modelCatalog.ts`, `ChatModelSelector.tsx`, `aiModels.ts`, `SovereignAgentOrchestrator.ts`, `CommandPalette.tsx`, `TokenTracker.ts`.

### C. Universal Data-Driven Vertical Pack Engine (`src/services/packs/verticalPackEngine.ts`)
* **Zero Hardcoded Industry Rules in Core:** Auto-discovers any vertical pack placed under `.agents/packs/<vertical_id>/` containing:
  * `vertical_manifest.json` (pack metadata, vault folder mappings, review gates, MCP server bindings, deterministic deadline rules)
  * `tag_taxonomy.yaml` (weighted keyword classifiers, auto-tags, priority levels)
  * `SKILL.md` (domain grounding protocol & QA rules)
* **Flagship Starter Pack #1:** `.agents/packs/ca_law_wcab_pi/` + `.agents/skills/ca-law-wcab-pi-intake-qa/SKILL.md`. Wired directly into `quickRoutineRunner.ts` so incoming emails/documents are auto-tagged, routed to the right vault folder, and staged with `AWAITING_APPROVAL` when `review_gate_required` is set.

### D. Global Quick Routines, Multi-Email Calendar Sync & Background Isolation
* **Global Right-Sidebar Routines (`RightToolbar.tsx`, `activeContextStore.ts`, `quickRoutineRunner.ts`):** Run any routine from Email, Calendar, Tasks, or Dashboard. Pulls live IMAP inbox (`pageSize: 100`) with client-side sender/subject/body matching, creates **one deduplicated Calendar event + Priority Task + SutraDrive brief per matching email** (with stale-year `2026 → 2027` roll-forward), and posts a Review Card to Dashboard & HQ Review Queue.
* **Persistent Background Autonomy (`src/cortex/Heartbeat.ts`):** `Auto: LIVE` persists across reloads (`localStorage`) and dispatches scheduled (non-`On-Demand`) routines via `quickRoutineRunner` from any page without needing `/hq` open.
* **True Parallel HQ & Background Routine Isolation (`hqStore.ts`, `GenieFlowHQPage.tsx`):** `runningMissionIds: string[]` enables concurrent missions; `addMission(..., { activate: false })` + `isSubagent: isBackgroundRoutine` ensures background routines never hijack `activeMissionId` or pop open the user's side viewport.
* **Universal Anti-Loop Circuit Breaker & Clean Memory Graph (`SovereignAgentOrchestrator.ts`):**
  * Catches consecutive meta/bookkeeping tool loops (`update_task_steps`, `save_brain_memory`, `create_entities`, `read_graph`, `list_custom_tools`) after 2 turns by stripping the tool, and trips a forced final text synthesis at 3 turns (or 3 identical tool calls / 4 repetitive non-coding calls).
  * Cleaned Phase 3 Knowledge Graph ingestion to store only verified high-signal entities (`ADJ*`, statutes, case citations, core systems) instead of ALL-CAPS/Title-Case noise.

### E. Cross-Device Cloud SutraDrive, Parent Task Cards & SEO/GEO
* **Cloud SutraDrive & Attached Drive MCP Tools (`GenieDrivePage.tsx`, `McpToolRegistry.ts`):** Auto-opens in `cloud` mode on remote/mobile browsers; added `save_to_cloud_drive` and cloud/attached-drive fallback in `find_files` and `view_file`.
* **Parent Case Cards (`TasksPage.tsx`):** Collapsible parent case/project cards with Sub-Agent Role badges, `Sync to Calendar`, and `Run All`.
* **SEO & AI Search (`index.html`, `SEO.tsx`, `public/robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`):** Canonicalized to `https://sutraflow.us`, full Open Graph/Twitter/JSON-LD (`Organization`, `WebSite`, `SoftwareApplication`, `FAQPage`), and `SutraDrive` branding across marketing pages.

### F. Phase 1 Parity Upgrades, 4 Hive Brain Packs & Live Production Verification (December 23–24, 2026)
* **All 4 Hive Brain Vertical Packs Live (`.agents/packs/`):** Auto-discovered by `VerticalPackEngine`:
  * `ca_law_wcab_pi` (California Law Firms — WCAB / PI / Litigation)
  * `tpa_claims` (TPAs / Claims Administrators)
  * `qme_medlegal` (QME & Treating Physicians / Med-Legal Clinics)
  * `medical_liens` (Medical Collections & Lien Clinics)
* **Zero-PHI-Egress Routine Mode (`routineStore.ts`, `RoutineEditorModal.tsx`, `quickRoutineRunner.ts`):** Per-routine `localOnly` toggle forces strict local RTX 4090 Ollama (`127.0.0.1:11434`) execution with zero cloud LLM fallback.
* **Deterministic Triple-Reconciliation Math Auditor (`verify_ledger_math`):** Registered across `McpToolRegistry.ts`, local unified MCP (`sutra_mcp_unified.py`), and remote Edge MCP (`workers/mcp-gateway.ts`).
* **Declarative Mandatory Deficit Gate (`pre_flight_checks`):** Configured in `vertical_manifest.json` + `evaluatePreFlightDeficits()` in `verticalPackEngine.ts` + exposed via `list_vertical_packs` and `evaluate_vertical_pack` on both Local and Edge MCPs.
* **Non-Payment MCP Kill-Switch (`workers/mcp-gateway.ts`, `supabase/migrations/20261223_mcp_api_keys_killswitch.sql`):** Verifies SHA-256 hashed Bearer tokens against Supabase `mcp_api_keys` (60s cache) and automatically returns `HTTP 402 Payment Required` when `is_active = false`, `subscription_status` is inactive/past-due, or `expires_at` has passed.
* **Hands-Free Cloudflare Deploys & 100% Green Live Smoke Test:** Deployed to `https://sutraflow.us` (Version `787acfa2-ca45-4def-a789-d70ee0d27324`) using `CLOUDFLARE_API_TOKEN` in local gitignored `.env` + `NODE_OPTIONS='--use-system-ca'`. Verified live in Chrome with 0 console/CORS/4xx/5xx errors across `/`, `/solutions`, `/pricing` (Intake modal), `/auth/login`, `/robots.txt`, and `/llms.txt`.

---

## 7. Architecture Upgrade (December 24, 2026 — SutraFlow v2.8 Self-Building, Self-Healing & Mobile Companion OS)

> **Live Production Domain:** `https://sutraflow.us` (Cloudflare Worker `sutraflow-us` — updated Dec 25, 2026)  
> **Rollback Safety Tag:** `checkpoint/pre-calm-ui-2026-12-25` (at `9435894`)

### A. Hub-and-Spoke Vertical Pack Architecture (Zero Hardcoding)
* **SutraFlow = Universal Hub; Vertical Frontends (e.g., Elite Law on `localhost:5173`) = Spokes:**
  * SutraFlow's `/dashboard` stays strictly universal (`Today's Brief`, `Deliverables`, `Priority Tasks`).
  * The **Vertical Packs & Connected Apps (MCP Hub)** control plane (`VerticalPackHudStrip.tsx`) lives inside **Settings → AI Core** (`src/pages/Settings.tsx`), staying dormant on Universal Core until enabled there or invoked over MCP by a connected vertical app.
* **All 4 Vertical Packs Complete (`.agents/packs/*/vertical_manifest.json`):**
  * All 4 packs (`ca_law_wcab_pi`, `tpa_claims`, `qme_medlegal`, `medical_liens`) now define declarative `pre_flight_checks` (2 gates each) AND declarative `hud_preset` blocks (4 KPIs, 3 launch prompts, starter Zero-PHI routine).
  * `workers/mcp-gateway.ts` directly imports all 4 JSON manifests (zero hardcoded `ca_law_wcab_pi` rules in Edge MCP), and all 3 engines (`verticalPackEngine.ts`, `workers/mcp-gateway.ts`, `sutra_mcp_unified.py`) normalize underscored filenames (`cover_letter.pdf`, `proof_of_service.pdf`).

### B. Self-Building Workflows & Self-Healing Memory Graph
* **Prompt-Built Routines (`McpToolRegistry.ts`):** Added `create_quick_routine` and `list_quick_routines` to Universal Core so users can prompt Agent HQ to author, save, and schedule autonomous `.md` routines directly into `useRoutineStore` + disk without hardcoding vertical workflows in TypeScript.
* **Self-Healing Memory Graph (`src/services/ai/memoryGraphHealer.ts`, `src/cortex/Heartbeat.ts`):** Runs automatically on startup and hourly (zero LLM cost, plus `heal_memory_graph` HQ tool) to merge case/whitespace duplicate entities, repair dangling/duplicate relations, and structurally prune orphaned low-signal legacy noise nodes with zero hardcoded word lists.

### C. HQ, Auth, Electron Drive & IMAP Reliability Hardening
* **Clean Agent HQ UX (`SovereignAgentOrchestrator.ts`, `GenieFlowHQPage.tsx`, `ExecutionTraceCard.tsx`):**
  * Eliminated false `"Autonomy stopped after Step X / Continue Execution"` banners on normal `finish: stop` completions.
  * Stripped duplicate final-turn streamed text from `Thought` blocks and auto-collapsed `Thought` accordions on completion.
  * Removed aggressive `finalContent.length > 250` auto-pop-out into the right Split Panel Viewport (plain answers stay in chat; real `write_to_file` outputs or clicking `Pop Out` open the panel).
* **Reliable IMAP Email Search (`McpToolRegistry.ts`, `workers/imap-client.ts`):**
  * Upgraded `email_search_inbox` to mirror `quickRoutineRunner.ts`: fetches latest 100 messages without flaky server-side IMAP `UID SEARCH TEXT`, resolves folder aliases (`ALL`, `All Mail`, `Sent`, etc.) against real IMAP folders, filters client-side across sender/subject/body, and **coalesces + caches IMAP fetches for 60s** so parallel LLM searches share 1 connection and never trip Gmail concurrent-login throttling.
* **Electron Drives, Auth Focus Spam & Console Hygiene:**
  * Fixed Electron `Drives & Vaults: 0` wipe on Supabase sign-in (`runtimeMode.ts`, `SupabaseProvider.tsx`, `attachedDriveStore.ts`) and separated `My_Memory_Vault` vs. `.GENIEFLOW_MASTER` labels.
  * Eliminated repeated `SIGNED_IN` / `Google token expired` window-focus spam (`SupabaseProvider.tsx`, `useTokenRefresh.ts`), stripped API key prefix logs (`aiService.ts`, `env.ts`), deduplicated utility-routing boot logs (`aiServiceFactory.ts`), rebranded `electron/preload.ts` (`SutraFlow Earth Bridge`), and fixed YAML frontmatter in `subpoena-records-intelligence/SKILL.md`.

### D. Voice-First Mobile Web Presence & Companion OS (`MobileCompanionApp.tsx`, `LoginPage.tsx`, `ThemeContext.tsx`)
* **Mobile-First Login & Light Mode Default (Live on `sutraflow.us`):** Hid desktop promo hero on `< lg` screens in `LoginPage.tsx`, added top-right Light/Dark toggle, and defaulted `ThemeContext.tsx` to crisp Light mode unless Dark is explicitly chosen.
* **Dedicated Mobile Companion Shell (`MobileCompanionApp.tsx` + `public/manifest.json`):**
  * `src/components/mobile/MobileCompanionApp.tsx` (wired in `AppLayout.tsx` for `< 768px` with 1-tap Desktop toggle) provides a 4-tab voice-first phone OS (**Voice HQ**, **Today**, **Notes**, **Brain**) with Tap-to-Speak orb, `?voice=1` deep link, PWA `share_target`, 4 home-screen shortcuts, TTS readout toggle, 1-tap Copy on AI drafts, voice-to-note capture, and 6 quick chips (**Draft Doc**, **Exhibit Pages**, **Plan of Action**, **Search Brain**, **New Routine**, **Brief My Day**).

### E. Calm Studio Desktop UI, `.md` Discipline & Intent-Based Tool Scoping (December 25, 2026)
* **Calm Studio Desktop Layout (`Header.tsx`, `ExecutionTraceCard.tsx`, `AppLayout.tsx`):**
  * Auto-tucked far-right `RightToolbar` inside `/hq` (dropping from 3 vertical rails to 2 while keeping it visible on Dashboard/Email/Calendar/Tasks/Drive).
  * Streamlined desktop `Header.tsx` to keep everyday novice-friendly controls visible (**Quick Notepad**, **Zoom**, **Fullscreen**, **Dashboard**, **Split**, **Bell**) while tucking secondary/admin actions (**Theme**, **Voice**, **Feedback**, **Refresh**, **Settings**) into a fixed `⋮` popover.
  * Updated `ExecutionTraceCard.tsx` to default to a single Antigravity-style live status line (`<activeAction>… · 4.2s >`), expandable on click.
* **`.md` Artifact Discipline & Smart Tool Scoping (`SovereignAgentOrchestrator.ts`, `McpToolRegistry.ts`):**
  * Enforced strict `.md` creation rules (reply directly in chat for Q&A, greetings, and quick email/calendar lookups; write `.md` files only for durable briefs, exhibit indexes, multi-section plans, case logs, or `.agents/` routines/skills).
  * Added intent-based tool pruning in `getScopedToolDefinitions()` so heavy specialized schemas (`generate_image`, `ingest_pdf_ocr`, `create_custom_tool`, `open_app_preview`, `verify_ledger_math`, etc.) are only injected when relevant to the prompt, cutting Turn-1 input token bloat.

---

## 8. Architecture Upgrade (December 26, 2026 — SutraFlow v2.9 Thin-Client Deck Suite, Direct Cloudflare Workers, Global Skills & SutraCast 4090)

> **Live Production Ecosystem (`*.sutraflow.us` — All Direct Cloudflare Workers + Static Assets):**
> - **SutraFlow OS & Hub:** `https://sutraflow.us` & `https://sutraflow.us/apps` (`sutraflow-us`, Version `1afa4405-2c01-4d63-9c3e-47d3dd7662e9`; MCP Gateway live at `/api/mcp/health` — `HTTP 200`, 11 active tools)
> - **SavorDeck:** `https://savordeck.sutraflow.us` (`savordeck-sutraflow`, Version `447bba34-9c16-48fa-b746-c96101f2d62c`)
> - **FormVault** *(repo: `movedeck`)*: `https://formvault.sutraflow.us` (`formvault-sutraflow`, Version `cc4549f7-189c-4cca-bd80-aebb98e8451d`)
> - **ActionDeck:** `https://actiondeck.sutraflow.us` (`actiondeck-sutraflow`, Version `477af318-9701-44c3-844b-b09e59cfc314`)

### A. Thin-Client Deck Suite Over One Fat-MCP Hub (`Universal Deck Protocol v1.2`)
* **Architectural Doctrine:** Consumer PWAs (`SavorDeck`, `FormVault`, `ActionDeck`) remain ultra-fast, single-purpose **Thin Clients** (`$4.99/mo · $29.99/yr` for SavorDeck & FormVault; `$9.99/mo · $49.99/yr` Pro for ActionDeck; 5 free server-gated pulls each), while cross-app smart rules, `.md` SOP vaults, and workflow automation live once inside the **Fat SutraFlow MCP Hub** (`https://sutraflow.us/mcp`, `$39–$49/mo` Founding / `$299–$999/mo` Office DFY).
* **Unified App Launcher (`src/pages/AppsPage.tsx`, `src/pages/HomePage.tsx`, `src/App.tsx`):** Added public `/apps` launcher page and top-level `Apps` navigation link on `sutraflow.us`.
* **Shared Prefixed Supabase Auth & Anti-Tamper Security:** `SavorDeck` (`savordeck_*`) and `ActionDeck` (`actiondeck_*`) share one Supabase project (`qxuctbccoilkvxlkkziy.supabase.co`) with strictly prefixed tables, RLS, anti-tamper entitlement triggers, separate `delete_my_*_data()` RPCs, server-side Master Admin allowlist (`apexcg25@gmail.com`, `pinnacleconsulting432@gmail.com`), 2-tab Sign In / Create Account / Magic Link / **Reset Password** UI, and 2-second debounced Auto Cloud Sync.
* **Multimodal Social Ingestion Pipeline (All 3 Deck Apps):**
  * **TikTok:** Pulls full word-for-word WebVTT ASR spoken transcripts via `videoMeta.subtitleLinks`.
  * **Instagram Reels & Carousels:** Passes `.mp4` Reels (≤15 MB inline) and up to 8 Carousel slide photos inline to `gemini-3.5-flash-lite` Vision OCR (fallback `gemini-3.8-flash`) so on-image exercises/recipes are extracted in exact order.
  * **Cloudflare Worker Deployment Rule:** Delete Netlify's `dist/_redirects` and `dist/desktop.ini` before `npx wrangler deploy` (prevents Cloudflare Assets `[code: 100324]` infinite-loop rejection) and set `NODE_OPTIONS='--use-system-ca'` on Windows hosts.

### B. ActionDeck × SutraFlow MCP Flywheel & Global Skills (`~/.agents/skills/`)
* **ActionDeck Core Capabilities (`C:\00 apps\actiondeck`):** 1-tap TikTok/IG/YouTube extraction, Voice-to-Plan Mic (`useVoiceDictation.ts`), collapsible full spoken transcript viewer, Creator Avatar filtering, **SutraFlow MCP Custom Action Plan Builder** (`/api/generate-plan` with `🤖 Automatable` pills linking to `sutraflow.us/mcp`, `/masterclass`, `/solutions`), 1-click **Antigravity / Claude `.md` IDE Handoff**, and Sprint `.ics` scheduling.
* **Global Cross-Runtime Skills Installed (`C:\Users\Ftt\.agents\skills\`):**
  1. `sutraflow-product-to-launch` (7-phase commercial launch & zero-code-churn Phase 7 GTM handoff)
  2. `actiondeck-execution-coach` (TDD-verified: converts ActionDeck `-ide-handoff.md` exports into Thin-Client/Fat-MCP splits, MCP tool contracts, VA offload briefs, and `.ics` sprints)
  3. `sovereign-4090-gtm-pipeline` (TDD-verified: enforces P0 Privacy/PII Quarantine Gate, local RTX 4090 NVENC/Ollama/QLoRA training, sanitized VA offload, and `SEEK_APPROVAL` social posting)

### C. SutraCast 4090 Local GPU Engine & Creator "Reverse Push" Strategy
* **Local RTX 4090 Engine (`G:\My Drive\.GENIEFLOW_MASTER\03_APPS\SUTRAFLOW_GTM\sutra_4090_engine\`):**
  * `privacy_gate.py` (HMAC-signed P0 PII / `ADJ` / `.env` / `localhost` / No-Secret-Sauce pre-flight scanner)
  * `render_vertical_shorts_4090.py` (`h264_nvenc` RTX 4090 9:16 vertical short renderer with `crop_top_px: 88` + `crop_bottom_px: 56` + vertical compliance footers)
  * `export_4090_protocol_dataset.py` & `Modelfile.sutraflow-4090` → Registered live local Ollama specialist model **`sutraflow-director:4090`** (`FROM qwen4:35b-a3b`, 36 GB) + 16 P0-clean ChatML/ShareGPT QLoRA records (`sutraflow_protocols_sft.jsonl`).
  * `post_queue_dispatcher.py` (`SEEK_APPROVAL` human-gated multi-app omnichannel queue for TikTok, IG Reels, YouTube Shorts, and Make/n8n/Postiz/Buffer webhooks).
* **Sovereign Academy & Creator Distribution:** Added Module 06 (`MODULE_06_DECK_SUITE_APP_BUILDING_WALKTHROUGH.md`), Unified All-Apps Launch & VA Offload Command Plan, ManyChat 9-keyword DM matrix, and the **Creator Reverse-Push Voice Studio & 30%/40%/50% Rev-Share Playbook**.





