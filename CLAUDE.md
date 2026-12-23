# 💻 SUTRAFLOW OS: AGENT & IDE CONSTITUTION (`c:\00 apps\sutraflow`)

> **Single Source of Truth:**
> - **Architecture & Current State (v2.7):** [`ARCHITECTURE.md`](./ARCHITECTURE.md)
> - **Active Execution Plan & Next Sprint:** [`ROADMAP_PLAN.md`](./ROADMAP_PLAN.md)
> - **Agent Rules & Playbooks:** [`AGENTS.md`](./AGENTS.md)

## Quick Context for Any IDE / Agent (Antigravity, Claude Code, Cursor, Windsurf)
* **Canonical Repo:** `c:\00 apps\sutraflow` (`https://github.com/ftt369432/sutraflow.git` — `main`)
* **Live Production Site:** `https://sutraflow.us` (Cloudflare Worker `sutraflow-us`)
* **Default Local GPU Model (RTX 4090 / Ollama `:11434`):** `qwen4-fable:35b-a3b` (plus `nomic-embed-text:latest` for RAG/embeddings).
* **Core Pillars (Dec 23, 2026):**
  * **Sovereign Agent HQ (`/hq`):** `src/pages/GenieFlowHQPage.tsx`, `src/store/hqStore.ts` (parallel `runningMissionIds`, isolated background routines), `src/services/ai/SovereignAgentOrchestrator.ts` (ReAct loop + universal anti-loop circuit breaker + clean Phase 3 memory graph).
  * **Universal Vertical Pack Engine:** `src/services/packs/verticalPackEngine.ts` + `.agents/packs/<vertical_id>/` (flagship pack: `ca_law_wcab_pi`). Never hardcode vertical logic in core.
  * **Global Quick Routines & Autonomy:** `src/services/routines/quickRoutineRunner.ts`, `src/components/layout/RightToolbar.tsx`, `src/cortex/Heartbeat.ts` (persistent `Auto: LIVE` background scheduling).
  * **Hardened Cloud Proxy:** `workers/mcp-gateway.ts` (`/api/nvidia/*` with Supabase JWT auth, strict CORS, rate limiting; zero secrets in `VITE_*`).
* **Standard Commands:**
  * Dev Server (Locked to Port 3000): `npx vite --port 3000 --strictPort`
  * Typecheck: `npx tsc --noEmit`
  * Production Build: `npm run build`
  * Production Deploy: `npx wrangler deploy` (run `npx wrangler login` first if OAuth token expired)
