---
name: client-ops-automation
description: Playbook for deploying turnkey business operations workflows including lead qualification and instant response, inbox triage, calendar booking coordination, SOW and proposal drafting, and executive KPI digest reporting.
---

# Client Operations Automation Playbook

Use this skill whenever the user wants to **automate client-facing or internal business operations**, including **inbound lead qualification**, **executive inbox triage**, **meeting & calendar coordination**, **Statement of Work (SOW) & proposal generation**, **client onboarding orchestration**, or **weekly KPI / executive digest reporting**.

---

## 1. The 5 Turnkey Operations Workflows

### Workflow 1: Inbound Lead Qualification & Sub-5-Minute Response
- **Objective:** Enrich, score, and draft a tailored response + discovery booking prompt within minutes of inquiry.
- **Execution Steps:**
  1. Parse inbound lead payload (name, company domain, role, stated pain point, budget/timeline signals).
  2. Enrich company context via `search_web` and `extract_web_page` on the prospect's domain (core offering, team size indicators, tech stack signals) — skip public web calls if Privacy Tier is `Local GPU Only`.
  3. Score against Ideal Customer Profile (ICP) rubric (`0–100` across **Fit**, **Urgency**, **Authority**, **Value**):
     - **Score $\ge$ 75 (Tier-1 Fast-Track):** Stage hyper-personalized executive reply referencing 2 concrete prospect specifics + direct calendar booking slots + notify account owner.
     - **Score 45–74 (Tier-2 Discovery Nurture):** Stage qualification reply asking 2 high-signal scoping questions + attach relevant case study summary.
     - **Score $<$ 45 (Non-ICP / Referral):** Stage polite resource redirect without consuming senior calendar capacity.
  4. Persist prospect entity and qualification score via `create_entities`.

### Workflow 2: Zero-Noise Inbox Triage & Action Extraction
- **Objective:** Convert cluttered email threads into prioritized action queues and ready-to-send draft replies.
- **Classification Buckets:**
  - `P0 — Revenue / SLA Critical` (active client blocker, contract redline, payment issue — respond $<$ 2h)
  - `P1 — Decision / Approval Needed` (internal sign-off, vendor quote, scheduling confirmation — respond same day)
  - `P2 — Informational / Delegate` (FYI updates, status reports — summarize & archive/assign)
  - `P3 — Noise / Cold Outreach` (newsletters, unsolicited pitches — suppress)
- **Output:** Ranked triage table + extracted tasks (owner, due date, source message) + staged replies awaiting human approval.

### Workflow 3: Calendar & Discovery Call Prep Packet
- **Objective:** Eliminate unprepped meetings and manual back-and-forth scheduling.
- **Execution Steps:**
  1. Propose 3 timezone-normalized meeting windows with explicit duration and agenda bullets.
  2. Compile a **1-Page Pre-Call Intelligence Brief** prior to every booked call:
     - Counterparty snapshot & historical relationship notes (`search_nodes`).
     - Stated bottlenecks & hypothesized ROI levers.
     - 5 high-leverage discovery questions + desired next-step commitment.

### Workflow 4: Executive Proposal & Statement of Work (SOW) Compiler
- **Objective:** Turn discovery notes or audit findings into a clear, margin-protected SOW ready for signature.
- **Mandatory SOW Architecture:**
  1. **Executive Objective & Quantified Business Case:** Current baseline vs. target post-automation state.
  2. **Scope of Work & Phased Deliverables:** Explicit numbered deliverables mapped to Wave 1 / Wave 2 / Wave 3 milestones.
  3. **Out-of-Scope Boundaries:** Explicit exclusions to prevent scope creep.
  4. **Data Privacy & Compute Governance:** Local-GPU vs. Cloud model routing commitments and credential ownership (client owns all keys, repos, and infrastructure).
  5. **Commercial Terms & Acceptance Criteria:** Fixed-fee / retainer schedule, milestone sign-off tests, and launch timeline.

### Workflow 5: Weekly Executive KPI & Operations Digest
- **Objective:** Synthesize scattered operational CSVs, task logs, billing exports, and pipeline updates into a single board-ready weekly pulse.
- **Execution Steps:**
  1. Use Python via `run_command` (never mental math) to compute exact week-over-week deltas across revenue/pipeline, SLA response times, hours saved by agents, utilization, and overdue tasks.
  2. Output a crisp **Red / Amber / Green (RAG) Executive Scorecard**, top 3 operational wins, top 3 bottlenecks requiring leadership intervention, and concrete owners for the coming week.

---

## 2. Operational Safety & Quality Guardrails

- **Human Approval Before External Dispatch:** Always stage outbound client emails, calendar invites, and SOW pricing tables for explicit user confirmation before sending.
- **Zero Synthetic Metrics:** Every dollar figure, percentage delta, date, and company fact in a proposal or KPI digest must trace directly to user-supplied files, terminal calculations, or cited web extractions.
- **Memory Continuity:** Record key client preferences, pricing tiers, stakeholder names, and approved SOW milestones in the persistent memory graph (`create_entities` / `add_observations`) to compound operational context over time.
