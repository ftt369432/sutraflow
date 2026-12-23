# SutraFlow OS — Active Roadmap & IDE Handoff Plan

> **Last Updated:** December 23, 2026  
> **Repo:** `c:\00 apps\sutraflow` (`https://github.com/ftt369432/sutraflow.git` — `main` @ `f337993`)  
> **Live Site:** `https://sutraflow.us` (Cloudflare Worker `sutraflow-us`)  
> **Architecture Reference:** [`ARCHITECTURE.md`](./ARCHITECTURE.md)

---

## 0. Immediate Launch Gate (Before Paid Marketing / Social Traffic)

- [ ] **Deploy latest `main` (`f337993`) to Cloudflare Workers (`sutraflow.us`)**:
  ```powershell
  cd "c:\00 apps\sutraflow"
  npx wrangler login
  npx wrangler deploy
  ```
  *(Includes: `VerticalPackEngine` + `ca_law_wcab_pi`, universal anti-loop circuit breaker, background routine isolation, multi-email Calendar/Task sync, persistent `Auto: LIVE` Heartbeat, and aligned `PricingPage.tsx` enterprise compliance copy.)*
- [ ] **Incognito New-User Smoke Test on `https://sutraflow.us`**:
  - Sign up with a fresh test account (no local RTX 4090).
  - Verify Agent HQ chat, Cloud SutraDrive upload/read, IMAP Email connect, and Pricing → Business Agentification Intake lead submission.
- [ ] **Optional Self-Serve Stripe Checkout**:
  - Current paid buttons cleanly route to the **Business Agentification Intake** modal (ideal for B2B/law-firm concierge onboarding).
  - For instant self-serve credit card checkout, add `VITE_STRIPE_LINK_PRO_MONTHLY`, `VITE_STRIPE_LINK_PRO_YEARLY`, `VITE_STRIPE_LINK_TEAM_MONTHLY`, `VITE_STRIPE_LINK_TEAM_YEARLY` in Cloudflare / build env (see `src/services/payment/stripeService.ts`).

---

## 1. Phase 1 — Antigravity-Parity Universal Upgrades (Next Sprint)

> **Cardinal Rule:** Keep SutraFlow OS **100% universal**. Never hardcode industry-specific legal/WCAB/client names into core orchestration or UI — drive all vertical behavior declaratively through `.agents/packs/<vertical_id>/` and MCP tools.

### 1.1 Zero-PHI-Egress (`localOnly`) Routine & Mission Mode
* **Goal:** Allow any sensitive routine or mission (HIPAA/WCAB/medical-legal) to enforce **strict local-only execution** (RTX 4090 Ollama + deterministic IMAP/Drive/Calendar tools) with **zero fallback** to cloud NVIDIA/Gemini/Claude.
* **Files to touch:**
  * `src/store/routineStore.ts` — add optional `localOnly?: boolean` to `AutonomousRoutine`.
  * `src/components/hq/RoutineEditorModal.tsx` — add a **Zero-Cloud-Egress (Local GPU Only)** toggle.
  * `src/services/routines/quickRoutineRunner.ts` — when `routine.localOnly` is true, route AI synthesis strictly to local Ollama (`127.0.0.1:11434` / `qwen4-fable:35b-a3b`) or deterministic summary only; never call `nvidiaBuild.generateText`.

### 1.2 Deterministic Triple-Reconciliation Math Audit Tool (`verify_ledger_math`)
* **Goal:** Eliminate LLM arithmetic errors on invoices, liens, penalties, and billing ledgers before any document or petition is finalized.
* **Checks enforced deterministically:**
  * `sum(row_totals) === subtotal`
  * `subtotal - credits + penalties + interest === grand_total`
  * `net_units * unit_rate === row_total` (within `$0.01` rounding tolerance)
  * Returns structured `{ passed: boolean, discrepancies: [...] }` JSON.
* **Files to touch:**
  * `src/services/mcp/McpToolRegistry.ts` — register `verify_ledger_math` in `UNIVERSAL_EXTENSION_TOOLS` (callable by any vertical pack: legal, medical billing, accounting, business ops).

### 1.3 Declarative Mandatory Deficit Gate (`pre_flight_checks`) in `VerticalPackEngine`
* **Goal:** Before drafting any high-stakes deliverable (e.g., Trial Brief, Recon, Audit Report, Demand), automatically verify that required source documents exist in the active mission/vault and block/flag missing records instead of hallucinating.
* **Files to touch:**
  * `.agents/packs/ca_law_wcab_pi/vertical_manifest.json` — add declarative `pre_flight_checks` (e.g., `required_documents`, `blocking_mode: "flag_deficit"`).
  * `src/services/packs/verticalPackEngine.ts` — add `evaluatePreFlightDeficits(pack, availableFileNames, deliverableType)` returning missing required artifacts.
  * `src/services/routines/quickRoutineRunner.ts` & `src/services/ai/SovereignAgentOrchestrator.ts` — inject any detected deficit notice before drafting.

---

## 2. Phase 2 — Enterprise "Must-Have" Packs & Workspace Presets

1. **Email-Verified Automated Invoicing & Duplicate-Billing Shield**
   - Routine + MCP helper that cross-checks billable deliverables against Sent email attachments and prior invoice PDFs in SutraDrive/Vault to flag unbilled work and prevent double-billing.
2. **Additional Vertical Starter Packs** (`.agents/packs/<vertical_id>/`):
   - `tpa_claims_defense` (TPAs & Carriers)
   - `qme_ame_physicians` (QME/AME Medical-Legal Evaluators)
   - `medical_lien_collections` (Lien & Collections Operations)
   - `business_ops_agency` (General Business & Agency Ops)
3. **Dual-Persona / Multi-Persona Command HUD Presets**:
   - Load dashboard KPI widgets, default routines, and quick filters dynamically from the active Vertical Pack instead of hardcoding persona-specific dashboards.
4. **Optional Knowledge Graph Cleanup Utility**:
   - Add a 1-click "Prune Noise Entities" button in Settings / Memory Graph to remove legacy pre-v2.7 regex junk (`HELLO`, `YOUR`, `VERIFIED`, `DISK`, `GROUNDING`).

---

## 3. Non-Negotiable Engineering Guardrails (For All IDEs & Agents)

1. **Secrets Hygiene:** Never put real API keys or `SUPABASE_SERVICE_ROLE_KEY` in `VITE_*` variables. Keep `NVIDIA_API_KEY` server-side only (`.env` locally + Cloudflare Worker Secrets in production). Keep `.env` working for local testing.
2. **Universal Core:** Put all industry taxonomy, deadline rules, and compliance gates in `.agents/packs/<vertical_id>/` — never hardcode them in core orchestrator/UI files.
3. **Verify Before Push:** Always run `npm run build` in `c:\00 apps\sutraflow` before committing and pushing to `main`.
4. **Local GPU Model:** Default local model is `qwen4-fable:35b-a3b` on Ollama (`127.0.0.1:11434`); `nomic-embed-text:latest` is used for local embeddings.
