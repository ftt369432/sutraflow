# 💻 SUTRAFLOW OS: AGENT & IDE CONSTITUTION (`c:\00 apps\sutraflow`)

> **Single Source of Truth:**
> - **Architecture & Current State (v2.7 — Live Production):** [`ARCHITECTURE.md`](./ARCHITECTURE.md)
> - **Active Execution Plan & Phase 2 Sprint:** [`ROADMAP_PLAN.md`](./ROADMAP_PLAN.md)
> - **Agent Rules & Playbooks:** [`AGENTS.md`](./AGENTS.md)

## Quick Context for Any IDE / Agent (Antigravity, Claude Code, Cursor, Windsurf)
* **Canonical Repo:** `c:\00 apps\sutraflow` (`https://github.com/ftt369432/sutraflow.git` — `main`)
* **Live Production Site:** `https://sutraflow.us` (Cloudflare Worker `sutraflow-us` — verified 100% green Dec 24, 2026)
* **Default Local GPU Model (RTX 4090 / Ollama `:11434`):** `qwen4-fable:35b-a3b` (plus `nomic-embed-text:latest` for RAG/embeddings).
* **Core Pillars (Dec 24, 2026):**
  * **Sovereign Agent HQ (`/hq`):** `src/pages/GenieFlowHQPage.tsx`, `src/store/hqStore.ts` (parallel `runningMissionIds`, isolated background routines), `src/services/ai/SovereignAgentOrchestrator.ts` (ReAct loop + universal anti-loop circuit breaker + clean Phase 3 memory graph).
  * **Universal Vertical Pack Engine & 4 Hive Brains:** `src/services/packs/verticalPackEngine.ts` + `.agents/packs/{ca_law_wcab_pi,tpa_claims,qme_medlegal,medical_liens}/` (with declarative `pre_flight_checks` Deficit Gate). Never hardcode vertical logic in core.
  * **Unified Single MCP (Local + Edge):** `src/mcp_servers/sutra_mcp_unified.py` and `workers/mcp-gateway.ts` (`https://sutraflow.us/mcp`) both expose `verify_ledger_math`, `list_vertical_packs`, and `evaluate_vertical_pack`, with a live Supabase `mcp_api_keys` billing kill-switch (`HTTP 402`).
  * **Global Quick Routines & Zero-PHI Autonomy:** `src/services/routines/quickRoutineRunner.ts` (supports `localOnly` Zero-PHI-Egress + multi-email Calendar/Task deduplication), `src/components/layout/RightToolbar.tsx`, `src/cortex/Heartbeat.ts` (persistent `Auto: LIVE`).
  * **Hardened Cloud Proxy:** `workers/mcp-gateway.ts` (`/api/nvidia/*` with Supabase JWT auth, strict CORS, rate limiting; zero secrets in `VITE_*`).
* **Standard Commands:**
  * Dev Server (Locked to Port 3000): `npx vite --port 3000 --strictPort`
  * Typecheck: `npx tsc --noEmit`
  * Production Build: `npm run build`
  * Hands-Free Production Deploy (Windows / Node 24): load `CLOUDFLARE_API_TOKEN` from `.env`, set `NODE_OPTIONS='--use-system-ca'`, and run `npx wrangler deploy`.
