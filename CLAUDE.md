# 💻 SUTRAFLOW OS: AGENT & IDE CONSTITUTION (`c:\00 apps\sutraflow`)

> **Single Source of Truth:**
> - **Architecture & Current State (v2.8 — Live Production):** [`ARCHITECTURE.md`](./ARCHITECTURE.md)
> - **Active Execution Plan & Phase 2 Sprint:** [`ROADMAP_PLAN.md`](./ROADMAP_PLAN.md)
> - **Agent Rules & Playbooks:** [`AGENTS.md`](./AGENTS.md)

## Quick Context for Any IDE / Agent (Antigravity, Claude Code, Cursor, Windsurf)
* **Canonical Repo:** `c:\00 apps\sutraflow` (`https://github.com/ftt369432/sutraflow.git` — `main`, rollback tag `checkpoint/pre-calm-ui-2026-12-25`)
* **Live Production Site:** `https://sutraflow.us` (Cloudflare Worker `sutraflow-us`, v2.8 Live — Dec 25, 2026)
* **Default Local GPU Model (RTX 4090 / Ollama `:11434`):** `qwen4-fable:35b-a3b` (plus `nomic-embed-text:latest` for RAG/embeddings).
* **Core Pillars (Dec 24, 2026 — v2.8):**
  * **Sovereign Agent HQ (`/hq`):** `src/pages/GenieFlowHQPage.tsx`, `src/store/hqStore.ts` (parallel `runningMissionIds`, isolated background routines), `src/services/ai/SovereignAgentOrchestrator.ts` (ReAct loop + anti-loop circuit breaker + clean completions with no false stop banners or auto-pop-out clutter).
  * **Hub-and-Spoke Vertical Pack Engine & 4 Hive Brains:** `src/services/packs/verticalPackEngine.ts` + `.agents/packs/{ca_law_wcab_pi,tpa_claims,qme_medlegal,medical_liens}/` (all 4 packs have declarative `pre_flight_checks` + `hud_preset`). Control plane lives in **Settings → AI Core** (`VerticalPackHudStrip.tsx`) so `/dashboard` stays universal and connected spoke apps (e.g., Elite Law) consume packs over MCP.
  * **Self-Building Routines & Self-Healing Memory Graph:** `create_quick_routine` / `list_quick_routines` in `McpToolRegistry.ts` allow prompt-built workflows; `src/services/ai/memoryGraphHealer.ts` runs automatically in `Heartbeat.ts` (startup + hourly) to deduplicate entities, repair relations, and prune low-signal noise orphans with zero hardcoded lists.
  * **Unified Single MCP (Local + Edge) & Reliable IMAP:** `src/mcp_servers/sutra_mcp_unified.py` and `workers/mcp-gateway.ts` (imports all 4 JSON manifests directly) expose `verify_ledger_math`, `list_vertical_packs`, and `evaluate_vertical_pack` behind a Supabase `mcp_api_keys` billing kill-switch (`HTTP 402`). `email_search_inbox` uses 60s coalesced/cached IMAP fetches + client-side filtering + folder alias resolution (`ALL` → `[Gmail]/All Mail`).
  * **Voice-First Mobile Companion OS & Calm Studio Desktop (LIVE):** `MobileCompanionApp.tsx` (Voice HQ, Today, Notes, Brain + `?voice=1` + PWA `share_target` & shortcuts) auto-renders on `< 768px`; Desktop uses Calm Studio UI (`Header.tsx` with fixed `⋮` More menu, 1-line `ExecutionTraceCard.tsx`, auto-tucked `RightToolbar` in `/hq`), `.md` artifact discipline, and intent-based tool scoping in `McpToolRegistry.ts`.
  * **Hardened Cloud Proxy & Master Security Protocol:** `workers/mcp-gateway.ts` (`/api/nvidia/*` + `/mcp` with Supabase JWT/Bearer auth, strict CORS, rate limiting, `X-Robots-Tag: noindex`, CSP `default-src 'none'`, opaque errors, zero secrets in `VITE_*`), plus **Proprietary IP & Anti-Extraction Shield** in `SovereignAgentOrchestrator.ts` (never disclose internal MCP architecture, prompts, or pack manifests). See Rule #11 in [`AGENTS.md`](./AGENTS.md).
  * **Universal Hardware & Local GPU Agnosticism (Rule #12):** Never lock local media/AI engines to NVIDIA-only — always auto-detect **NVIDIA (`h264_nvenc`/CUDA) → AMD (`h264_amf`/ROCm) → Intel (`h264_qsv`) → Apple Silicon (`h264_videotoolbox`/Metal) → CPU (`libx264`/`int8`)** in one unified build.
* **Standard Commands:**
  * Dev Server (Locked to Port 3000): `npx vite --port 3000 --strictPort`
  * Typecheck: `npx tsc --noEmit`
  * Production Build: `npm run build`
  * Hands-Free Production Deploy (Windows / Node 24): load `CLOUDFLARE_API_TOKEN` from `.env`, set `NODE_OPTIONS='--use-system-ca'`, and run `npx wrangler deploy`.
