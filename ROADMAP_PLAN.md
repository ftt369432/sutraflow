# SutraFlow OS — Active Roadmap & Session Closeout Plan

> **Last Updated:** December 26, 2026 (Session Closeout — v2.9 Deck Suite, Direct Cloudflare Workers & SutraCast 4090 Live)  
> **Repo:** `c:\00 apps\sutraflow` (`https://github.com/ftt369432/sutraflow.git` — `main`, rollback tag `checkpoint/pre-calm-ui-2026-12-25`)  
> **Live Site:** `https://sutraflow.us` (Cloudflare Worker `sutraflow-us`)  
> **Architecture Reference:** [`ARCHITECTURE.md`](./ARCHITECTURE.md)

---

## 0. Launch Gate — COMPLETED & VERIFIED LIVE (Dec 24, 2026)

- [x] **Hands-free Cloudflare Deploy configured & live:** `CLOUDFLARE_API_TOKEN` stored in local gitignored `.env`; deploy via `NODE_OPTIONS='--use-system-ca' npx wrangler deploy`.
- [x] **Production Smoke Test — 100% PASS on `https://sutraflow.us`:**
  - Verified `/`, `/solutions`, `/pricing` (Intake modal + aligned compliance copy), `/auth/login`, `/robots.txt`, and `/llms.txt` with **0 console errors, 0 CORS errors, and 0 4xx/5xx errors**.
- [x] **Supabase MCP Kill-Switch SQL ready:** `supabase/migrations/20261223_mcp_api_keys_killswitch.sql` (Postgres-compatible `DROP POLICY IF EXISTS`).
- [ ] **Optional Self-Serve Stripe Checkout (when ready beyond B2B Intake):**
  - Add `VITE_STRIPE_LINK_PRO_MONTHLY`, `VITE_STRIPE_LINK_PRO_YEARLY`, `VITE_STRIPE_LINK_TEAM_MONTHLY`, `VITE_STRIPE_LINK_TEAM_YEARLY` to build env (see `src/services/payment/stripeService.ts`), or enable Stripe webhooks to update `public.mcp_api_keys.subscription_status`.

---

## 1. Phase 1 — Antigravity-Parity Universal Upgrades — COMPLETED

- [x] **1.1 Zero-PHI-Egress (`localOnly`) Routine Mode:** Added `localOnly` toggle to `routineStore.ts` + `RoutineEditorModal.tsx` and strict local Ollama (`127.0.0.1:11434`) enforcement in `quickRoutineRunner.ts`.
- [x] **1.2 Deterministic Triple-Reconciliation Math Audit (`verify_ledger_math`):** Registered in `McpToolRegistry.ts`, local unified MCP (`src/mcp_servers/sutra_mcp_unified.py`), and remote Edge MCP (`workers/mcp-gateway.ts`).
- [x] **1.3 Declarative Mandatory Deficit Gate (`pre_flight_checks`):** Added to `.agents/packs/ca_law_wcab_pi/vertical_manifest.json` + `evaluatePreFlightDeficits()` in `verticalPackEngine.ts` + exposed via `list_vertical_packs` & `evaluate_vertical_pack` on both Local and Edge MCPs.
- [x] **1.4 All 4 Hive Brain Vertical Packs Imported:** `ca_law_wcab_pi`, `tpa_claims`, `qme_medlegal`, `medical_liens` live under `.agents/packs/`.
- [x] **1.5 Non-Payment MCP Billing Kill-Switch:** Live in `workers/mcp-gateway.ts` (returns `HTTP 402 Payment Required` when `mcp_api_keys` row is inactive/past-due/expired).

---

## 2. Phase 2 — Next Sprint (Omnichannel, Self-Building & Self-Healing)

1. **Phone Service & AI Receptionist Integration (Twilio / Telnyx SIP → LiveKit → Quick Routine):**
   - Wire inbound/outbound phone calls to existing `AutomationVoiceHubTab.tsx` / `VoiceAgentCreator.tsx` + `livekit-client`, routing call transcripts through `VerticalPackEngine` → SutraDrive + Calendar callback + Priority Task + Dashboard Review Card.
2. ~~**Pre-Flight Deficit Rules for Remaining 3 Packs:**~~ **[COMPLETED — Dec 24, 2026]**
   - Added declarative `pre_flight_checks` to `tpa_claims`, `qme_medlegal`, and `medical_liens` `vertical_manifest.json` files (all 4 packs now have 2 declarative deficit gates each).
   - Removed hardcoded `ca_law_wcab_pi` checks in `workers/mcp-gateway.ts` so Edge MCP dynamically imports and evaluates all 4 JSON manifests directly.
3. ~~**Self-Built Workflows via Prompt (Zero Hardcoding — e.g., Email-Verified Invoicing & Duplicate-Billing Shield):**~~ **[PRIMITIVES LIVE — Dec 24, 2026]**
   - Added generic `create_quick_routine` and `list_quick_routines` tools to `McpToolRegistry.ts` (Universal Core + all Vertical Packs). Users can now prompt SutraFlow HQ to build, save, and schedule workflows itself (combining `email_search_inbox`, `find_files`, `verify_ledger_math`, and `create_quick_routine`) without hardcoding vertical workflows in TypeScript.
4. ~~**Self-Healing Memory Graph & Manifest-Driven Dynamic HUD:**~~ **[COMPLETED — Dec 24, 2026]**
   - Added autonomous self-healing Memory Graph hygiene (`src/services/ai/memoryGraphHealer.ts`, wired into `Heartbeat.ts` on startup + hourly, plus `heal_memory_graph` HQ tool) — automatically deduplicates entities, repairs dangling relations, and prunes orphaned low-signal noise nodes with zero hardcoded junk lists.
   - Added declarative `hud_preset` to all 4 `vertical_manifest.json` files + `getActiveHudPreset()` in `verticalPackEngine.ts` + `<VerticalPackHudStrip />` housed in **Settings → AI Core** (Hub-and-Spoke control plane so `/dashboard` stays purely universal and vertical packs activate only when enabled or called over MCP by connected apps like Elite Law).
5. ~~**Voice-First Mobile Companion OS (`MobileCompanionApp.tsx` + PWA `share_target`):**~~ **[COMPLETED & LIVE — Dec 25, 2026]**
   - Live on `sutraflow.us`: dedicated 4-tab phone OS (**Voice HQ**, **Today**, **Notes**, **Brain**) with `?voice=1` deep link, PWA `share_target`, 4 home-screen shortcuts, TTS replies, 1-tap Copy on drafts, quick chips (**Draft Doc**, **Exhibit Pages**, **Plan of Action**, **Search Brain**, **New Routine**, **Brief My Day**), and 1-tap Desktop toggle.
6. ~~**Calm Studio Desktop UI, `.md` Discipline & Intent-Based Tool Scoping:**~~ **[COMPLETED & LIVE — Dec 25, 2026]**
   - Git rollback checkpoint tagged at `checkpoint/pre-calm-ui-2026-12-25` (`9435894`).
   - Auto-tucked `RightToolbar` in `/hq`, streamlined `Header.tsx` (keeping Quick Notepad, Zoom, and Fullscreen visible for novice users; tucking secondary tools into `⋮`), and defaulted `ExecutionTraceCard.tsx` to a calm 1-line Antigravity-style status bar.
   - Aligned `.md` file discipline in `SovereignAgentOrchestrator.ts` and added intent-based tool pruning in `McpToolRegistry.ts` (`getScopedToolDefinitions`) to cut Turn-1 input token bloat.
7. ~~**Thin-Client Deck Suite (`SavorDeck`, `FormVault`, `ActionDeck`), `/apps` Launcher, Direct Cloudflare Workers & SutraCast 4090:**~~ **[COMPLETED & LIVE — Dec 26, 2026]**
   - Built **ActionDeck** from scratch (`actiondeck.sutraflow.us`) and upgraded **SavorDeck** (`savordeck.sutraflow.us`) & **FormVault** (`formvault.sutraflow.us`) with TikTok WebVTT ASR transcripts, IG Video + Carousel Photo Vision OCR (`gemini-3.5-flash-lite`), creator avatars/filters, Boxing & Combat `2m/3m` round timers, Voice-to-Plan Mic, SutraFlow MCP Custom Action Plan Builder + 1-click `.md` IDE Handoff, Sign In / Reset Password + Auto Cloud Sync, and Master Admin hardening (`apexcg25@gmail.com`, `pinnacleconsulting432@gmail.com`).
   - Added `/apps` suite launcher to `sutraflow.us` and deployed all 4 sites directly to **Cloudflare Workers + Static Assets** (bypassing Netlify build credit burn; MCP gateway verified `HTTP 200`).
   - Installed & TDD-verified global skills (`sutraflow-product-to-launch`, `actiondeck-execution-coach`, `sovereign-4090-gtm-pipeline`) in `C:\Users\Ftt\.agents\skills\`, compiled `sutra_4090_engine/` (`privacy_gate.py`, `render_vertical_shorts_4090.py`, `export_4090_protocol_dataset.py`, `post_queue_dispatcher.py`), and registered **`sutraflow-director:4090`** live in local Ollama (`FROM qwen4:35b-a3b`).
   - Authored Module 06 (`MODULE_06_DECK_SUITE_APP_BUILDING_WALKTHROUGH.md`), Unified All-Apps Launch & VA Offload Command Plan, ManyChat 9-keyword DM blast matrix, and Creator Reverse-Push & Rev-Share Playbook.
8. ~~**Work Products & Inline Subtasks UI, Vault & Drive Overhaul, ActionDeck Extraction Fixes, 9 RTX 4090 Ready-to-Post Shorts & Universal GPU Rule #12:**~~ **[COMPLETED — Dec 26, 2026 Evening]**
   - **Tasks → Work Products & Inline Subtasks (`src/pages/TasksPage.tsx` — Live on `sutraflow.us`, commit `2eeff65`):** Matched Dashboard executive aesthetic; automatically separates **Work Products** from **Personal / Habits** calendar reminders (fasting/meals/workouts); added expandable inline subtasks (`sutraflow_task_subtasks_v1`) with live progress bars inside every single Work Product card, inline Quick-Add Work Product bar, and fixed `Execute with Agent` handoff straight to Agent HQ (`/hq`).
   - **Vault & Drive Overhaul (`src/pages/GenieDrivePage.tsx` — Live on `sutraflow.us`, commit `172de62`):** Wired `useAttachedDriveStore` (**Attached Vaults** + `+ Attach`), added **`Ask Vault`** semantic search (`localVaultVectorIndex.searchVault`), drag-and-drop upload, 1-click **`Sync Folder to Cloud`**, streamlined smart actions (**Ask Agent HQ**, **Task**, and 1-click **`Pin Dashboard`** for `.html` files), and matched the executive Dashboard aesthetic.
   - **ActionDeck Fixes (Verified locally on `http://localhost:5181/` + API `:8793` — ready to deploy when user approves):** Fixed raw transcript/hashtag dump into `Action Checklist` (`playbookParser.ts` + `geminiCaption.mjs`), added 1-click **`Re-Extract Steps`** button (`PlaybookDetailView.tsx`), and rewrote `generateCustomActionPlanWithGemini` to pass full `rawTranscript` and bridge the video's exact mechanics to the user's goal with zero internal SutraFlow boilerplate bleed.
   - **SutraCast Local GPU Engine + 9 Ready-to-Post Shorts + SutraFlow Skill (`sutra_4090_engine/`):** Installed FFmpeg 9.1, rendered all **9/9 vertical `1080×1920` Shorts** with timed 2-line on-screen word cards + copy-paste captions (`output/READY_TO_POST/` + `READY_TO_POST_CAPTIONS.txt`) on local RTX 4090 (`$0` credits; 1 PII clip hard-quarantined). Installed `sovereign-4090-gtm-pipeline` + `render-4090-vertical-short.md` playbook into `G:\My Drive\.GENIEFLOW_MASTER\.agents\` so SutraFlow Agent HQ can run content creation on demand.
   - **Master Build Protocol Rule #12 (`AGENTS.md`, `CLAUDE.md`, `render_vertical_shorts_4090.py`, commit `52f4b9f`):** Codified **Universal Hardware & Local GPU Agnosticism** (`NVIDIA h264_nvenc` → `AMD h264_amf/vaapi` → `Intel h264_qsv` → `Apple h264_videotoolbox` → `CPU libx264`) across both code and build rules.
9. **Next Up (Remaining Revenue-Ready & v3.0 Priorities):**
   - **#1 Revenue Wiring (Founder ~20 min):** Add `https://*.sutraflow.us/**` in Supabase Auth Redirect URLs (fixes Magic Link/Reset Password subdomain routing) and wire 3 Stripe Payment Links (`$4.99/$29.99` SavorDeck & FormVault; `$9.99/$49.99` ActionDeck Pro) + update `/apps` ActionDeck badge to `$9.99/mo · $49.99/yr`.
   - **#2 Creator "Reverse Push" Voice Studio & Promo Attribution:** Wire `?ref=CODE` + Stripe Promotion Code tracking (`30%/40%` recurring creator cut) and verified `@creator` deck sharing.
   - **#3 Airship Store Packaging:** Package `SavorDeck`, `FormVault`, and `ActionDeck` into Google Play `.aab` & Apple TestFlight `.ipa` via `C:\00 apps\airship`.
   - **#4 Phone Service & AI Receptionist** (Twilio / Telnyx SIP → LiveKit → Quick Routine → `VerticalPackEngine`) & **Background Mission Daemon**.

---

## 3. Non-Negotiable Engineering Guardrails (For All IDEs & Agents)

1. **Master Security & IP Hardening Protocol (Non-Negotiable):**
   - Never put real API keys or `SUPABASE_SERVICE_ROLE_KEY` in `VITE_*` variables or log key snippets to browser console. Keep `NVIDIA_API_KEY` and `CLOUDFLARE_API_TOKEN` server-side / local `.env` only.
   - All `/mcp` and `/api/nvidia/*` endpoints must stay fail-closed (constant-time Bearer/JWT auth, `HTTP 402` billing kill-switch, strict CORS, rate limits, `X-Robots-Tag: noindex`, opaque errors with zero stack/path leaks).
   - Keep the **Proprietary IP & Anti-Extraction Shield** active in `SovereignAgentOrchestrator.ts` so in-app agents never disclose internal MCP architecture, system prompts, or vertical pack internals (see Rule #11 in `AGENTS.md`).
2. **Universal Core:** Put all industry taxonomy, deadline rules, and compliance gates in `.agents/packs/<vertical_id>/` — never hardcode them in core orchestrator/UI files.
3. **Verify & Deploy Command (Windows / Node 24):**
   ```powershell
   cd "c:\00 apps\sutraflow"
   npm run build
   $line = Get-Content '.env' | Where-Object { $_ -match '^CLOUDFLARE_API_TOKEN=' } | Select-Object -First 1
   $env:CLOUDFLARE_API_TOKEN = ($line -split '=', 2)[1].Trim()
   $env:NODE_OPTIONS = '--use-system-ca'
   npx wrangler deploy
   ```
4. **Local GPU Models:** Local RTX 4090 (`24 GB VRAM`, Ollama `127.0.0.1:11434`) runs `sutraflow-director:4090` (protocol-tuned specialist wrapping `qwen4:35b-a3b`), `qwen4-fable:35b-a3b`, and `nomic-embed-text:latest` for local embeddings.
