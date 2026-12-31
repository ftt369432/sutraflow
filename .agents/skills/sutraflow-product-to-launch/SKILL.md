---
name: sutraflow-product-to-launch
description: End-to-end SutraFlow build-to-launch pipeline covering repo alignment, P0 commercial security audit, deterministic validation gates, automation/watchdogs, EULA and sanitized BYOK packaging, live backend verification, and zero-code marketing handoff. Use when taking any SutraFlow app, engine, or vertical from prototype to sellable, automated release.
---

# SutraFlow Product-to-Launch Pipeline

Follow these **7 phases in order** when taking any SutraFlow product, tool, or vertical from working prototype to automated, commercial-ready release. Never skip P0 security checks or validation gates to ship faster.

---

## Phase 1 — Top-Down Repo & Doc Alignment
1. Locate the active source of truth (check timestamps, `git log`, and recent handoff notes — don't trust stale architecture docs).
2. Update the project's master architecture & TODO doc to match reality:
   - Live version vs. planned version
   - Correct filesystem paths (no old drive letters)
   - Prioritized backlog: **P0** (sell/security blockers) → **P1** (automation/add-ons) → **P2** (integrations) → **P3** (future upgrades)
3. Inspect database schemas and row counts before writing automation against them.

## Phase 2 — P0 Commercial & Security Audit (Must Pass Before Packaging)
Scan all distributable code (`engine/`, `src/`, `supabase/`, `.env.example`) for:
1. **Zero hardcoded personal identity:** Remove personal emails, names, or founder keys from client-facing code (`env` var or neutral support address like `support@sutraflow.app`).
2. **No forgeable client-side licensing:** Never embed static signing salts or checksum secrets in distributed Python/JS. Use server-side redemption RPCs (e.g., Supabase `redeem_sutra_license`) or asymmetric signatures (Ed25519).
3. **Hardened RLS / auth triggers:** Confirm users cannot `UPDATE` or `INSERT` privileged columns (`role`, `license_tier`, `license_key_masked`). Add `BEFORE INSERT/UPDATE` triggers and `set search_path = public` on all `security definer` functions.
4. **Zero `service_role` keys on clients:** Never include `SUPABASE_SERVICE_ROLE_KEY` (or equivalent admin keys) in `.env.example` or desktop code.
5. **Clean `.gitignore`:** Block `.venv/`, `cache/`, `logs/`, `dist/`, `*.enc`, `*.db`, `.env`, `*.pdf`, and internal `SESSION_HANDOFF_*.md` notes before pushing to Git.

## Phase 3 — Deterministic Validation & Anti-Overfitting Gate
For trading, legal scoring, or any quantitative/automated decision system:
1. Keep research/validation **air-gapped** from live execution (read-only DB URI, zero broker/mutation imports).
2. Backfill real, representative data before judging performance (never tune on empty or wrong-timeframe caches).
3. Run deterministic checks:
   - Out-of-sample (OOS) split + rolling walk-forward windows
   - Realistic friction/fees/error tolerances
   - Parameter-cliff stability checks (neighboring values shouldn't collapse)
   - Optional stateless adversarial LLM audit *only* on passing candidates
4. Log **every** trial (passed, rejected, and flagged) to prevent survivorship bias.
5. Auto-gate live modes strictly by evidence (`FULL_AUTO` | `SEEK_APPROVAL` | `PAUSED`).

## Phase 4 — Automation, Digest & Dead-Man's Switch
Wire a full closed-loop daily cycle:
1. **Data refresh / post-close job** (keep caches current).
2. **Overnight validation job** emitting a clean machine-readable state file (e.g., `cache/watchlist_state.json`).
3. **Morning digest** (`ntfy.sh` / Telegram / email) with deduplication, key KPIs, active gating, and explicit timestamps/data-freshness labels.
4. **Heartbeat watchdog** (dead-man's switch) checking server health + state-file freshness and firing urgent alerts on stalls.
5. Use cross-platform env loading (`env_loader.py` instead of OS-specific shell calls) and ship both **Linux cron** and **Windows Task Scheduler** templates (always use `pythonw.exe` on Windows so scheduled jobs never flash console windows).

## Phase 5 — Legal, Packaging & Sanitized Release
1. Include a clear **EULA & Risk Disclaimer** matching the vertical (non-RIA for trading, CA Bar/HIPAA for legal/medical, zero-custody BYOK, no warranty/liability).
2. Build a **sanitized release ZIP** via the packager script — verify it excludes `cache/`, `logs/`, `.env`, local DBs, `__pycache__/`, and personal files.
3. Keep Python `.venv` / local runtimes **outside** cloud-synced folders (Google Drive/OneDrive) when moving between home and work PCs.

## Phase 6 — Live Backend Verification
Verify live endpoints directly before claiming completion (never assume SQL or webhooks were applied):
- Probe core tables (`HTTP 200`).
- Probe privileged RPCs (e.g., confirm `redeem_sutra_license` returns auth-required instead of `404 PGRST202`).
- Test one clean smoke run of the packaged ZIP / launcher and confirm support email routing.
- Verify Stripe/payment webhook inserts paid keys into the license registry before taking live payments.

## Phase 7 — Credit-Efficient Marketing Handoff (Zero Code Churn)
1. Hand off creative/GTM work to a separate agent using this **locked template**:
   - Explicitly forbid touching code directories (`engine/`, `src/`, `assets/`, `supabase/`, `dist/`).
   - Provide **verified product facts only** (real proof points, zero hype/fake returns).
   - Include mandatory compliance rules (non-RIA / CA Bar / HIPAA / CAN-SPAM).
   - Output directly to `<project>/marketing/`:
     1. `HOOK_VIDEO_60S_SCRIPTS.md` (3 scripts w/ timestamps, VO, visuals, single CTA)
     2. `LANDING_PAGE_COPY.md` (Hero, Problem, 3 Pillars, Features, Proof, Pricing, FAQ, Disclaimer)
     3. `TRUST_AND_COMPLIANCE_ONE_PAGER.md` (security, zero-custody BYOK, RLS, compliance)
     4. `LAUNCH_POSTS_AND_OUTREACH.md` (X/LinkedIn, Reddit/community, 3-touch B2B email)
     5. `VIDEO_STORYBOARD_PROMPTS.md` (scene-by-scene Kling/Veo/Runway b-roll prompts)
2. Keep engineering/coding sessions focused strictly on UI/program build, execution, security, webhooks, and checkout wiring.

---

## Creative & UI Build Integration Rules
When using this skill inside **any UI, app, or program build**:
- **UI & Frontend:** Keep light/dark high-contrast tokens, zero idle animation loops, sequence-ID guards on async fetches, and clear human-in-the-loop controls (`FULL_AUTO` / `SEEK_APPROVAL` / `PAUSED` or Draft / Approve / Send).
- **Program / Backend:** Modular single-responsibility engines, strict read-only data shields for AI/research modules, cross-platform `env_loader` (no OS-specific shell fallbacks), and local `.venv` outside cloud-synced drives.
- **Creative & Video Assets:** Always feed the creative agent real, verified UI screenshots / data outputs from Phase 3–6 — never synthetic win-rate claims or unverified numbers.

---

## Go / No-Go Exit Criteria
- [ ] Zero P0 secrets/emails/forgeable licenses/RLS holes found by scan
- [ ] Validation gate ran on real data and all trials logged
- [ ] Digest + watchdog dry-runs verified with exact field mappings
- [ ] Sanitized release ZIP built and checked
- [ ] Live backend tables + RPCs probed and confirmed `200`
- [ ] Marketing assets generated in `marketing/` without modifying code
- [ ] Manual gates tracked honestly (Git push, payment webhook, fresh-PC test, support email)
