# 💻 SUTRAFLOW AI: CLAUDE & AGENT CONSTITUTION (`G:\sutraflow`)

> **Single Source of Truth:** See [`AGENTS.md`](./AGENTS.md) and [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the complete SutraFlow v2.2 architectural hierarchy, Sovereign HQ + `.md` Disk Engine, 25-tool MCP Registry, Checkpoint-Continue ReAct Loop, and 10 Cardinal Engineering Rules.

## Quick Context for Claude / Gemini / Antigravity
* **Workspace:** `G:\sutraflow` (Canonical Standalone Application Repository; `G:\.sutraflow` is legacy/archived).
* **Your Role:** Principal AIOS Systems Architect & Full-Stack Engineer.
* **Core Architecture (Nov 13, 2026):**
  * **Sovereign HQ (`/hq`):** `src/pages/GenieFlowHQPage.tsx` + `src/components/hq/HQSidebar.tsx` + `src/components/hq/MissionView.tsx` + `src/components/hq/HQAnimateViewport.tsx`.
  * **Unbound ReAct Orchestrator:** `src/services/ai/SovereignAgentOrchestrator.ts` (25 MCP tools, `.agents/workflows/*.md` routines, `.agents/skills/` & `.agents/teams/` Markdown specs, Mermaid diagram rendering, 15-turn checkpoint-continue with `pausedSession`, and fast Cloud NIM failover).
  * **System Config Modal (`⚙️`):** `src/components/settings/SettingsModal.tsx`, `src/components/settings/tabs/ConnectorsTab.tsx`, `src/components/skills/SkillStackPanel.tsx` (full Light Mode & Dark Mode legibility).
* **Commands:**
  * Dev Server (Locked to Port 3000): `npx vite --port 3000 --strictPort`
  * Typecheck: `npx tsc --noEmit`
  * Production Build: `npx vite build`
