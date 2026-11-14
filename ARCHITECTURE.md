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
        NIM2["Tier 1B: Fast Cloud Failover\n(meta/llama-3.3-70b-instruct)"]
        GPU["Tier 2: Local RTX 4090\n(Ollama :11434 / vLLM :8000)"]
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
* `SkillStackPanel.tsx` displays all **25 Core Sovereign MCP Tools** and **54+ Local `.agents/` Skills & Workflows** with live `Sync Disk` support.
